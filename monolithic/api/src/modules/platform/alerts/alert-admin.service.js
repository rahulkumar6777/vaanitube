import { createHash } from "node:crypto";
import { enqueueNotification } from "../../notifications/notification.service.js";
import { PlatformAlert } from "./alert.model.js";
import { NotificationDelivery } from "../../notifications/notification.model.js";
import { acknowledgeAlert, resolveAlert } from "./alert.service.js";

const queryTimeout = 2500;
const alertProjection = "-lastBufferedId -dedupeKey -__v";
const deliveryProjection = "-claimToken -leaseUntil -dedupeKey -__v";

async function list(model, query, projection, key) {
    const { filter, limit } = query;
    const records = await model.find(filter).select(projection)
        .sort({ createdAt: -1, _id: -1 }).limit(limit + 1)
        .maxTimeMS(queryTimeout).lean();

    const hasMore = records.length > limit;
    if (hasMore) records.pop();
    const last = records.at(-1);
    return {
        [key]: records,
        pagination: {
            limit,
            hasMore,
            nextCursor: hasMore && last ? `${last.createdAt.toISOString()}|${last._id}` : null
        }
    };
}

export function getAlerts(query) {
    return list(PlatformAlert, query, alertProjection, "alerts");
}
export function getDeliveries(query) {
    return list(NotificationDelivery, query, deliveryProjection, "deliveries");
}
export function getAlertById(id) {
    return PlatformAlert.findById(id).select(alertProjection).maxTimeMS(queryTimeout).lean();
}

export async function getAlertSummary() {
    const rows = await PlatformAlert.aggregate([
        { $match: { resolvedAt: null } },
        { $group: { _id: "$status", count: { $sum: 1 } } }
    ]).option({ maxTimeMS: queryTimeout });
    const counts = Object.fromEntries(rows.map(row => [row._id, row.count]));
    return {
        open: counts.open ?? 0,
        acknowledged: counts.acknowledged ?? 0,
        active: (counts.open ?? 0) + (counts.acknowledged ?? 0)
    };
}

function snapshot(alert) {
    return {
        status: alert.status,
        acknowledgedBy: alert.acknowledgedBy ?? null,
        acknowledgedAt: alert.acknowledgedAt ?? null,
        resolvedBy: alert.resolvedBy ?? null,
        resolvedByType: alert.resolvedByType ?? null,
        resolvedAt: alert.resolvedAt ?? null,
        resolutionReason: alert.resolutionReason ?? ""
    };
}

export async function mutateAlert({
    id, operation, actorId, reason, context, createAuditLog, auditActions
}) {
    if (typeof actorId !== "string" || !actorId || actorId.length > 128 ||
        !context?.requestId) throw new Error("Invalid trusted admin context");
    if (!["acknowledge", "resolve"].includes(operation)) throw new Error("Invalid operation");

    return await PlatformAlert.db.transaction(async session => {
        const before = await PlatformAlert.findById(id).session(session).maxTimeMS(queryTimeout).lean();
        if (!before) return { missing: true };

        const after = operation === "acknowledge"
            ? await acknowledgeAlert(id, actorId, session)
            : await resolveAlert(id, { actorId, actorType: "admin", reason }, session);

        if (!after) return { conflict: true };

        await createAuditLog({
            requestId: context.requestId,
            actorId,
            actorType: "admin",
            action: operation === "acknowledge" ? auditActions.acknowledge : auditActions.resolve,
            resource: auditActions.resource,
            resourceId: id,
            before: snapshot(before),
            after: snapshot(after),
            reason,
            ipAddress: context.ipAddress,
            userAgent: context.userAgent
        }, session);

        // Manual resolution is not proof of dependency recovery.
        const { dedupeKey, lastBufferedId, __v, ...safe } = after;
        return { alert: safe };
    });
}

export async function getNotificationChannels() {
    const channels = [];
    for (const channel of ["discord", "email"]) {
        const last = await NotificationDelivery.findOne({ channel })
            .select("status lastErrorCode updatedAt sentAt")
            .sort({ updatedAt: -1, _id: -1 }).maxTimeMS(queryTimeout).lean();
        channels.push({ channel, configured: true, lastRecordedDelivery: last ?? null });
    }
    return { channels, note: "Historical delivery status, not a live connectivity probe." };
}

export async function queueTestNotification({ channel, actorId, context, reason, createAuditLog, auditActions }) {
    if (!["discord", "email"].includes(channel) || !actorId || !context?.requestId) {
        throw new Error("Invalid notification test context");
    }

    // One Discord test globally per minute, one email test per admin per minute.
    const destination = channel === "discord" ? "platform-emergency" : actorId;
    const bucket = Math.floor(Date.now() / 60000);
    const notificationId = "test:" + createHash("sha256")
        .update(JSON.stringify([channel, destination, bucket])).digest("hex");

    return await NotificationDelivery.db.transaction(async session => {
        const result = await enqueueNotification({
            notificationId,
            type: "test_notification",
            payload: {
                title: "VaaniTube notification test",
                message: "An authorized administrator requested a notification channel test.",
                severity: "info",
                occurredAt: new Date()
            },
            recipients: [{ channel, audience: "admin", recipientId: destination }]
        }, session);

        if (!result.queued) return { limited: true };

        await createAuditLog({
            requestId: context.requestId, actorId, actorType: "admin",
            action: auditActions.testNotification, resource: auditActions.notificationResource,
            resourceId: notificationId,
            before: { queued: false },
            after: { queued: true, channel, notificationId },
            reason, ipAddress: context.ipAddress, userAgent: context.userAgent
        }, session);

        return { notificationId, queued: result.queued };
    });
}
