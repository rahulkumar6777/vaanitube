import { createHash } from "node:crypto";
import { PlatformAlert } from "./alert.model.js";
import { createOrUpdateAlert, getActiveAlert, resolveAlert } from "./alert.service.js";
import { recordAlertWithNotifications } from "./alert-notification.service.js";
import { NotificationDelivery } from "../../notifications/notification.model.js";
import { enqueueNotification } from "../../notifications/notification.service.js";
import { createPlatformAlertPayload } from "../../notifications/templates/platform-alert.template.js";
import { NOTIFICATION_TYPE_FLAGS as TYPES } from "../../notifications/notification.constants.js";

const queryTimeout = 2500;
const reason = "The monitoring rule is healthy again.";

// Record a known successful direct Discord delivery without sending it again.
// This function is called only from the trusted in-memory emergency buffer.
async function recordEmergencyDiscord(alert, type, sentAt, payload, session) {
    if (!sentAt) return;

    const notificationId = `platform:${alert._id}:${type}`;
    const channel = "discord";
    const audience = "admin";
    const recipientId = "platform-emergency";

    await enqueueNotification({
        notificationId,
        alertId: alert._id,
        type,
        payload: payload ?? createPlatformAlertPayload(alert, type),
        recipients: [{ channel, audience, recipientId }]
    }, session);

    const dedupeKey = createHash("sha256").update(JSON.stringify([
        notificationId, channel, audience, recipientId
    ])).digest("hex");

    // Never steal an active claim or overwrite a sent receipt.
    await NotificationDelivery.updateOne({
        dedupeKey,
        status: { $in: ["pending", "failed", "skipped"] }
    }, {
        $set: {
            status: "sent",
            sentAt,
            nextAttemptAt: null,
            lastErrorCode: "",
            claimToken: null,
            leaseUntil: null
        },
        $max: { attempts: 1 }
    }, { session, runValidators: true }).maxTimeMS(queryTimeout);
}

export function createAlertMonitoringService(notificationService) {
    const reminderSlots = new Map();
    async function observe(input) {
        return await recordAlertWithNotifications(input, notificationService);
    }

    async function recover(rule) {
        return await PlatformAlert.db.transaction(async session => {
            const existing = await getActiveAlert(rule.type, rule.source, rule.target, session);
            if (!existing) return null;

            const alert = await resolveAlert(String(existing._id), {
                actorId: "platform-worker",
                actorType: "system",
                reason
            }, session);

            if (alert) {
                await notificationService.queuePlatformAlert(alert, TYPES.PLATFORM_ALERT_RECOVERED, { session });
            }

            return alert;
        });
    }

    async function replay(episode) {
        // Sequential buffer replay; the marker prevents re-applying a committed
        // buffer if the client lost the transaction response.
        return await PlatformAlert.db.transaction(async session => {
            const alreadyReplayed = await PlatformAlert.findOne({
                lastBufferedId: episode.id
            }).session(session).maxTimeMS(queryTimeout).lean();

            if (alreadyReplayed) return alreadyReplayed;

            let result;
            if (episode.existingAlertId && episode.observations === 0) {
                const existing = await PlatformAlert.findById(episode.existingAlertId)
                    .session(session).maxTimeMS(queryTimeout).lean();
                // Manual resolution while offline: do not reopen it.
                if (!existing || existing.resolvedAt) {
                    return existing ?? { resolvedAt: episode.resolvedAt };
                }
                result = { created: false, alert: existing };
            } else {
                result = await createOrUpdateAlert({
                    type: episode.rule.type,
                    source: episode.rule.source,
                    target: episode.rule.target,
                    severity: episode.rule.severity,
                    message: episode.rule.message,
                    firstSeenAt: episode.firstSeenAt,
                    observedAt: episode.lastSeenAt,
                    observationCount: episode.observations
                }, session);
            }

            let alert = result.alert;

            await PlatformAlert.updateOne({ _id: alert._id }, {
                $set: { lastBufferedId: episode.id }
            }, { session, runValidators: true }).maxTimeMS(queryTimeout);

            await recordEmergencyDiscord(alert, TYPES.PLATFORM_ALERT_OPENED,
                episode.openedSentAt, episode.openedPayload, session);

            // Already recovered? Keep the historical alert, but do not enqueue
            // a new, obsolete "service is down" email.
            if (result.created && !episode.resolvedAt) {
                await notificationService.queuePlatformAlert(alert, TYPES.PLATFORM_ALERT_OPENED, { session });
            }

            if (episode.resolvedAt) {
                alert = await PlatformAlert.findOneAndUpdate({
                    _id: alert._id,
                    resolvedAt: null
                }, {
                    $set: {
                        status: "resolved",
                        resolvedAt: episode.resolvedAt,
                        resolvedBy: "platform-worker",
                        resolvedByType: "system",
                        resolutionReason: reason
                    }
                }, {
                    session,
                    runValidators: true,
                    returnDocument: "after"
                }).maxTimeMS(queryTimeout).lean();

                if (!alert) throw new Error("Buffered resolution conflict");

                await recordEmergencyDiscord(alert, TYPES.PLATFORM_ALERT_RECOVERED,
                    episode.recoveredSentAt, episode.recoveredPayload, session);
                await notificationService.queuePlatformAlert(alert, TYPES.PLATFORM_ALERT_RECOVERED, { session });
            }

            return alert;
        });
    }

    async function remind(alert, reminderMs) {
        if (!reminderMs || alert.status !== "open" || alert.severity === "info") return;
        const slot = Math.floor((Date.now() - +new Date(alert.firstSeenAt)) / reminderMs);
        if (slot < 1) return;
        const id = String(alert._id);
        if (reminderSlots.get(id) === slot) return;
        await notificationService.queuePlatformAlert(alert, TYPES.PLATFORM_ALERT_REMINDER, {
            reminderKey: String(slot)
        });
        if (reminderSlots.size >= 1000 && !reminderSlots.has(id)) {
            reminderSlots.delete(reminderSlots.keys().next().value);
        }
        reminderSlots.set(id, slot);
    }

    return { observe, recover, replay, remind };
}
