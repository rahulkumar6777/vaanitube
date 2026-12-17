import { NOTIFICATION_TYPE_FLAGS } from "../notification.constants.js";

const styles = {
    critical: { label: "Critical", icon: "🔴", accent: "#E03D52", ink: "#B4233C", tint: "#FFF0F2" },
    warning: { label: "Warning", icon: "🟠", accent: "#ED941A", ink: "#954C08", tint: "#FFF4DB" },
    info: { label: "Info", icon: "🔵", accent: "#2563EB", ink: "#1D4EC0", tint: "#EAF1FF" },
    recovered: { label: "Recovered", icon: "🟢", accent: "#10A879", ink: "#067556", tint: "#DEF8EE" }
};

// Only the configured console origin can supply the action link.
export function getAlertsUrl(adminUrl) {
    if (!adminUrl) return null;
    try {
        const url = new URL(adminUrl);
        const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
        if (url.protocol !== "https:" && !(local && url.protocol === "http:")) return null;
        if (url.username || url.password || url.search || url.hash || url.pathname !== "/") return null;
        const link = url.origin + "/#alerts";
        return link.length <= 512 ? link : null;
    } catch {
        return null;
    }
}

// Format both channels at send time so already queued notifications use the same layout.
export function getAlertPresentation(payload, type, environment, alertId) {
    const recovered = type === NOTIFICATION_TYPE_FLAGS.PLATFORM_ALERT_RECOVERED;
    const reminder = type === NOTIFICATION_TYPE_FLAGS.PLATFORM_ALERT_REMINDER;
    const test = type === NOTIFICATION_TYPE_FLAGS.TEST_NOTIFICATION;
    const opened = type === NOTIFICATION_TYPE_FLAGS.PLATFORM_ALERT_OPENED;
    const style = recovered ? styles.recovered : styles[payload.severity];
    const id = /^[a-f\d]{24}$/i.test(alertId) ? String(alertId) : null;

    let event = "System alert";
    let timeLabel = "Occurred";
    let hint = "";
    if (test) {
        event = "Channel test";
        timeLabel = "Requested";
        hint = "No incident was opened.";
    } else if (recovered) {
        event = "Closed automatically";
        timeLabel = "Resolved at";
    } else if (opened || reminder) {
        event = reminder ? "Incident reminder" : "Incident opened";
        timeLabel = reminder ? "Reminder" : "First seen";
        if (id) hint = "Acknowledge the incident in Alerts to pause reminders.";
    }

    const names = { REDIS: "Redis", MONGODB: "MongoDB", STORAGE: "Storage", PROCESS: "Process", WORKER: "Worker" };
    const format = text => text.replace(/\b(REDIS|MONGODB|STORAGE|PROCESS|WORKER)\b/g, key => names[key]);
    const title = test ? "Test notification" : format(payload.title).replace(/[\r\n]+/g, " ").trim();
    const message = format(payload.message.trim());
    const stage = String(environment || "development").trim().slice(0, 64);

    return {
        style, event, timeLabel, hint, id, title, message,
        stage: stage.charAt(0).toUpperCase() + stage.slice(1)
    };
}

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
