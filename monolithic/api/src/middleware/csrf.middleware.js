
import { envs } from "../lib/env.js";
import { createSecurityEvent, SECURITY_EVENT_FLAGS } from "../modules/platform/security-events/security-event.service.js";

const SAFE_METHODS = new Set([
    "GET",
    "HEAD",
    "OPTIONS"
]);

const ALLOWED_ORIGINS = new Set((envs.CSRF_ALLOWED_ORIGINS || [])
    .map(origin => origin.trim())
    .filter(Boolean)
    .map(origin => {
        const url = new URL(origin);


        if (
            !["http:", "https:"].includes(url.protocol) || url.username || url.password || origin !== url.origin || (
                envs.NODE_ENV === "production" &&
                url.protocol !== "https:"
            )
        ) {
            throw new Error(
                "Invalid CSRF origin configuration"
            );
        }

        return url.origin;
    })
);

if (ALLOWED_ORIGINS.size === 0) {
    throw new Error(
        "CSRF allowed origins are not configured"
    );
}

function getRequestOrigin(req) {
    const origin = req.get("Origin");

    if (origin !== undefined) {
        return origin;
    }

    const referer = req.get("Referer");

    if (!referer) return null;

    try {
        return new URL(referer).origin;
    } catch {
        return null;
    }
}

export function csrfProtection(req, res, next) {

    if (SAFE_METHODS.has(req.method)) {
        return next();
    }

    const origin = getRequestOrigin(req);

    if (!origin || !ALLOWED_ORIGINS.has(origin)) {
        void createSecurityEvent(SECURITY_EVENT_FLAGS.CSRF_VIOLATION, req.context, req.user?._id);
        return res.status(403).json({
            success: false,
            code: "CSRF_INVALID_ORIGIN",
            message: "Request origin is not trusted."
        });
    }

    const csrfHeader = req.get("X-CSRF-Protection");

    if (csrfHeader !== "1") {
        void createSecurityEvent(SECURITY_EVENT_FLAGS.CSRF_VIOLATION, req.context, req.user?._id);
        return res.status(403).json({
            success: false,
            code: "CSRF_HEADER_REQUIRED",
            message: "CSRF protection header is required."
        });
    }

    return next();
}
