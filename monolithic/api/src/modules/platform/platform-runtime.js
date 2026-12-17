import { PlatformAlert } from "./alerts/alert.model.js";
import { NotificationDelivery } from "../notifications/notification.model.js";
import { createNotificationService } from "../notifications/notification.service.js";
import { createNotificationWorker } from "../../workers/notification.worker.js";
import { createPlatformWorker } from "../../workers/platform.worker.js";
import { createMonitoringRules } from "./monitoring/monitoring.rules.js";
import { createMonitoringService } from "./monitoring/monitoring.service.js";
import { createAlertMonitoringService } from "./alerts/alert-monitoring.service.js";

export function createPlatformRuntime({
    discordChannel,
    emailChannel,
    getAdminRecipientIds,
    resolveEmailRecipient,
    healthAdapters,
    adminEmailEnabled = true,
    warningEmailEnabled = false,
    monitorIntervalMs = 30000,
    notificationIntervalMs = 5000,
    reminderMs = 3600000,
    logger = console
}) {
    if (typeof getAdminRecipientIds !== "function" || typeof resolveEmailRecipient !== "function") {
        throw new Error("Notification recipient adapters required");
    }

    const notificationService = createNotificationService({
        getAdminRecipientIds,
        resolveEmailRecipient,
        discordChannel,
        emailChannel,
        adminEmailEnabled,
        warningEmailEnabled
    });

    const notificationWorker = createNotificationWorker({
        Delivery: NotificationDelivery,
        notificationService: {
            async deliverNotification(delivery) {
                // Do not send outdated outage/reminder messages after resolution.
                const opening = delivery.type === "platform_alert_opened";
                const reminder = delivery.type === "platform_alert_reminder";
                if (delivery.alertId && (opening || reminder)) {
                    const active = await PlatformAlert.exists({
                        _id: delivery.alertId,
                        resolvedAt: null,
                        ...(reminder ? { status: "open" } : {})
                    }).maxTimeMS(2500);
                    if (!active) return {
                        success: false, attempted: false, retryable: false,
                        skipped: true, errorCode: "ALERT_NO_LONGER_ACTIVE"
                    };
                }
                return notificationService.deliverNotification(delivery);
            }
        },
        intervalMs: notificationIntervalMs,
        logger
    });

    const collectObservations = createMonitoringRules({
        ...healthAdapters,
        getNotificationWorkerStatus: notificationWorker.getStatus
    });

    const alertStore = createAlertMonitoringService(notificationService);
    const monitoringService = createMonitoringService({
        collectObservations,
        alertStore,
        discordChannel,
        reminderMs,
        logger
    });

    const platformWorker = createPlatformWorker({
        monitoringService,
        intervalMs: monitorIntervalMs,
        logger
    });

    async function initialize() {
        // After existing MongoDB connect. No destructive syncIndexes.
        await PlatformAlert.createIndexes();
        await NotificationDelivery.createIndexes();
    }

    function start() {
        notificationWorker.start();
        platformWorker.start();
    }

    async function stop() {
        // Both stops synchronously cancel future timers, then drain active work.
        await Promise.all([platformWorker.stop(), notificationWorker.stop()]);
    }

    function getStatus() {
        return {
            platform: platformWorker.getStatus(),
            notifications: notificationWorker.getStatus(),
            scope: "this process",
            deployment: "single designated worker",
            notificationPolicy: { adminEmailEnabled, warningEmailEnabled, emergencyDiscordEnabled: true }
        };
    }

    return { initialize, start, stop, getStatus, notificationService };
}

// Use before process.exit(1) in your existing startup error handler.
// Do not include connection strings, secrets, stack traces or error objects.
export async function notifyStartupFailure(discordChannel) {
    if (!discordChannel) return false;
    const result = await discordChannel.send({
        title: "VaaniTube Startup Failed",
        message: "The backend could not initialize its dependencies, indexes or listener.",
        severity: "critical",
        occurredAt: new Date()
    });
    return result.success === true;
}
