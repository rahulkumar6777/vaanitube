export const ALERT_TYPE_FLAGS = Object.freeze({
    DEPENDENCY_UNAVAILABLE: "dependency_unavailable",
    WORKER_FAILED: "worker_failed",
    WORKER_STALE: "worker_stale",
    HIGH_ERROR_RATE: "high_error_rate",
    HIGH_LATENCY: "high_latency",
    HIGH_MEMORY_USAGE: "high_memory_usage",
    MAINTENANCE_ACTIVE: "maintenance_active"
});

export const ALERT_SOURCE_FLAGS = Object.freeze({
    MONGODB: "mongodb",
    REDIS: "redis",
    STORAGE: 'storage',
    SMTP: "smtp",
    API: "api",
    WORKER: "worker",
    PROCESS: "process",
    MAINTENANCE: "maintenance"
});

export const ALERT_SEVERITY_FLAGS = Object.freeze({
    INFO: "info",
    WARNING: "warning",
    CRITICAL: "critical"
});

export const ALERT_STATUS_FLAGS = Object.freeze({
    OPEN: "open",
    ACKNOWLEDGED: "acknowledged",
    RESOLVED: "resolved"
});

export const ALERT_ACTOR_TYPES = Object.freeze({
    ADMIN: "admin",
    SYSTEM: "system"
});


export const ALERT_TYPE_KEYS = Object.freeze(
    Object.values(ALERT_TYPE_FLAGS)
);

export const ALERT_SOURCE_KEYS = Object.freeze(
    Object.values(ALERT_SOURCE_FLAGS)
);

export const ALERT_SEVERITY_KEYS = Object.freeze(
    Object.values(ALERT_SEVERITY_FLAGS)
);

export const ALERT_STATUS_KEYS = Object.freeze(
    Object.values(ALERT_STATUS_FLAGS)
);

export const ALERT_ACTOR_KEYS = Object.freeze(
    Object.values(ALERT_ACTOR_TYPES)
);