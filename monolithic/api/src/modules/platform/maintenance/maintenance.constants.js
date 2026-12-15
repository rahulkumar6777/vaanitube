export const MAINTAINANCE_FLAGS = Object.freeze({
    enabled: "enabled",
    mode: "mode",
    startAt: "startAt",
    endAt: "endAt",
    message: "message",
    reason: "reason",
    updateBy: "updateBy",
    updateAt: "updateAt"
});

export const DEFAULT_MAINTENANCE_FLAGS = Object.freeze({
    enabled: false,
    mode: "full",
    startAt: null,
    endAt: null,
    message: "",
    reason: "",
    updateBy: null,
    updateAt: null
});

export const MAINTENANCE_KEYS = Object.freeze(
    Object.values(MAINTAINANCE_FLAGS)
);