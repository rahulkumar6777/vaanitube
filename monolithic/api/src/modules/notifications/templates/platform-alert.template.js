import { NOTIFICATION_TYPE_FLAGS } from "../notification.constants.js";


export function createPlatformAlertPayload(alert, type) {

    const source = alert.source.toUpperCase();


    if (type === NOTIFICATION_TYPE_FLAGS.PLATFORM_ALERT_RECOVERED) {

        return {
            title: `${source} Recovered`,
            message: alert.resolutionReason || `${source} is responding successfully again.`,
            severity: "info",
            occurredAt: alert.resolvedAt
        };
    }


    if (type === NOTIFICATION_TYPE_FLAGS.PLATFORM_ALERT_REMINDER) {

        return {
            title: `${source} Incident Reminder`,
            message: `The incident is still active. ${alert.message}`,
            severity: alert.severity,
            occurredAt: new Date()
        };
    }


    return {
        title: `${source} Incident Detected`,

        message: alert.message,

        severity: alert.severity,

        occurredAt: alert.firstSeenAt
    };
}