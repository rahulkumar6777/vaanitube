export const NOTIFICATION_CHANNEL_FLAGS = Object.freeze({
    EMAIL: "email",
    DISCORD: "discord"
});

export const NOTIFICATION_TYPE_FLAGS = Object.freeze({
    PLATFORM_ALERT_OPENED: "platform_alert_opened",
    PLATFORM_ALERT_RECOVERED: "platform_alert_recovered",
    PLATFORM_ALERT_REMINDER: "platform_alert_reminder",
    TEST_NOTIFICATION: "test_notification"
});

export const NOTIFICATION_AUDIENCE_FLAGS = Object.freeze({
    ADMIN: "admin",
    USER: "user"
});

export const NOTIFICATION_STATUS_FLAGS = Object.freeze({
    PENDING: "pending",
    SENDING: "sending",
    SENT: "sent",
    FAILED: "failed",
    SKIPPED: "skipped"
});

export const NOTIFICATION_SEVERITY_FLAGS = Object.freeze({
    INFO: "info",
    WARNING: "warning",
    CRITICAL: "critical"
});

export const NOTIFICATION_DEFAULTS = Object.freeze({
    MAX_ATTEMPTS: 3
});


export const NOTIFICATION_CHANNEL_KEYS = Object.freeze(
    Object.values(NOTIFICATION_CHANNEL_FLAGS)
);

export const NOTIFICATION_TYPE_KEYS = Object.freeze(
    Object.values(NOTIFICATION_TYPE_FLAGS)
);

export const NOTIFICATION_AUDIENCE_KEYS = Object.freeze(
    Object.values(NOTIFICATION_AUDIENCE_FLAGS)
);

export const NOTIFICATION_STATUS_KEYS = Object.freeze(
    Object.values(NOTIFICATION_STATUS_FLAGS)
);

export const NOTIFICATION_SEVERITY_KEYS = Object.freeze(
    Object.values(NOTIFICATION_SEVERITY_FLAGS)
);