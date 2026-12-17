export const AUDIT_ACTION_FLAGS = Object.freeze({
    FEATURE_UPDATED: "feature_update",
    MAINTENANCE_UPDATED: "maintenance_update",
    LEGAL_PUBLISHED: "legal_publish",
    LEGAL_RESTORED: "legal_restore",
    ALERT_ACKNOWLEDGED: "alert_acknowledged",
    ALERT_RESOLVED: "alert_resolved",
    NOTIFICATION_TEST_REQUESTED: "notification_test_requested"
});

export const AUDIT_RESOURCES_FLAGS = Object.freeze({
    FEATURE_FLAG: "feature_flag",
    MAINTENANCE: "maintenance",
    LEGAL_DOCUMENT: "legal_document",
    PLATFORM_ALERT: "platform_alert",
    NOTIFICATION: "notification"
});

export const AUDIT_ACTOR_TYPES = Object.freeze({
    ADMIN: "admin",
    USER: "user",
    SYSTEM: "system"
});

export const AUDIT_ACTION_KEYS = Object.freeze(
    Object.values(AUDIT_ACTION_FLAGS)
);

export const AUDIT_RESOURCE_KEYS = Object.freeze(
    Object.values(AUDIT_RESOURCES_FLAGS)
);

export const AUDIT_ACTOR_KEYS = Object.freeze(
    Object.values(AUDIT_ACTOR_TYPES)
);

export const DEFAULT_AUDIT_FLAGS = Object.freeze({
    requestId: null,
    actorId: null,
    ipAddress: null,
    userAgent: ""
});
