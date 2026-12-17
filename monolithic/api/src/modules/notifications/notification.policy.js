import {
    NOTIFICATION_CHANNEL_FLAGS,
    NOTIFICATION_TYPE_FLAGS
} from "./notification.constants.js";


export function getPlatformNotificationChannels(alert, type, { adminEmailEnabled = true, warningEmailEnabled = false } = {}) {

    const channels = [];


    // info alerts are available on the dashboard only
    if (alert.severity === "info") {
        return channels;
    }


    if (
        alert.severity === "warning" ||
        alert.severity === "critical"
    ) {

        channels.push(
            NOTIFICATION_CHANNEL_FLAGS.DISCORD
        );
    }


    const smtpUnavailable =
        alert.source === "smtp" &&
        type !== NOTIFICATION_TYPE_FLAGS.PLATFORM_ALERT_RECOVERED;


    if (
        adminEmailEnabled &&
        !smtpUnavailable &&
        (
            alert.severity === "critical" ||
            (
                alert.severity === "warning" &&
                warningEmailEnabled
            )
        )
    ) {

        channels.push(
            NOTIFICATION_CHANNEL_FLAGS.EMAIL
        );
    }

    return channels;
}