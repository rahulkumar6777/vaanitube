export const SECURITY_EVENT_FLAGS = Object.freeze({
    LOGIN_SUCCESS: "login_success",
    LOGIN_FAILED: "login_failed",
    LOGOUT: "logout",
    LOGOUT_ALL: "logout_all",
    INVALID_TOKEN: "invalid_token",
    TOKEN_EXPIRED: "token_expired",
    TOKEN_REFRESHED: "token_refreshed",
    REFRESH_TOKEN_REUSED: "refresh_token_reused",
    OTP_VERIFICATION_FAILED: "otp_verification_failed",
    PAYMENT_SIGNATURE_INVALID: "payment_signature_invalid",
    UNAUTHORIZED_ACCESS: "unauthorized_access",
    ADMIN_ACCESS_DENIED: "admin_access_denied",
    CSRF_VIOLATION: "csrf_violation",
    RATE_LIMIT_EXCEEDED: "rate_limit_exceeded"
});

export const SECURITY_EVENT_SEVERITY = Object.freeze({
    INFO: "info",
    WARNING: "warning",
    CRITICAL: "critical"
});

export const SECURITY_EVENT_KEYS = Object.freeze(
    Object.values(SECURITY_EVENT_FLAGS)
);

export const SECURITY_SEVERITY_KEYS = Object.freeze(
    Object.values(SECURITY_EVENT_SEVERITY)
);

export const DEFAULT_SECURITY_EVENT_FLAGS = Object.freeze({
    userId: null,
    scope: null,
    ipAddress: null,
    userAgent: ""
});