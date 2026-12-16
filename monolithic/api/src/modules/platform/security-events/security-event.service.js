import { SecurityEvent } from "./security-event.model.js";
import { SECURITY_EVENT_FLAGS, SECURITY_EVENT_KEYS, SECURITY_EVENT_SEVERITY } from "./security-event.constants.js";

export { SECURITY_EVENT_FLAGS };

const infoEvents = [
    SECURITY_EVENT_FLAGS.LOGIN_SUCCESS,
    SECURITY_EVENT_FLAGS.LOGOUT,
    SECURITY_EVENT_FLAGS.LOGOUT_ALL,
    SECURITY_EVENT_FLAGS.TOKEN_EXPIRED,
    SECURITY_EVENT_FLAGS.TOKEN_REFRESHED
];

// These checks can reject requests before any rate limiter runs.
const unthrottledEvents = [
    SECURITY_EVENT_FLAGS.CSRF_VIOLATION,
    SECURITY_EVENT_FLAGS.UNAUTHORIZED_ACCESS,
    SECURITY_EVENT_FLAGS.ADMIN_ACCESS_DENIED,
    SECURITY_EVENT_FLAGS.INVALID_TOKEN,
    SECURITY_EVENT_FLAGS.TOKEN_EXPIRED
];
const MAX_PENDING_ANONYMOUS_WRITES = 8;
let pendingAnonymousWrites = 0;
let skippedAnonymousEvents = 0;

export async function createSecurityEvent(event, context, userId = null) {

    const limitWrites = userId === null && unthrottledEvents.includes(event);
    if (limitWrites && pendingAnonymousWrites >= MAX_PENDING_ANONYMOUS_WRITES) {
        skippedAnonymousEvents++;
        return null;
    }

    if (limitWrites) pendingAnonymousWrites++;

    try {

        if (!SECURITY_EVENT_KEYS.includes(event)) {
            throw new Error("Invalid security event");
        }

        if (!context || typeof context.requestId !== "string" || !context.requestId.trim()) {
            throw new Error("Invalid request context");
        }

        if (userId !== null && (typeof userId !== "string" || !userId.trim() || userId.length > 128)) {
            throw new Error("Invalid user identity");
        }


        // here i decide the severity based on the security event
        let severity = SECURITY_EVENT_SEVERITY.WARNING;
        if (infoEvents.includes(event)) severity = SECURITY_EVENT_SEVERITY.INFO;
        if (event === SECURITY_EVENT_FLAGS.REFRESH_TOKEN_REUSED) severity = SECURITY_EVENT_SEVERITY.CRITICAL;


        // here i create the security event
        const securityEvent = await SecurityEvent.create({
            requestId: context.requestId,
            userId,
            scope: context.scope ?? null,
            event,
            severity,
            ipAddress: context.ipAddress ?? null,
            userAgent: typeof context.userAgent === "string" ? context.userAgent.replace(/[\r\n]/g, " ").slice(0, 512) : ""
        });

        return securityEvent;

    } catch (error) {

        // here use the existing project logger
        console.error("[SECURITY_EVENT] Failed to record security event");

        return null;
    } finally {
        if (limitWrites) pendingAnonymousWrites--;
        if (!pendingAnonymousWrites && skippedAnonymousEvents) {
            console.warn("[SECURITY_EVENT] Skipped anonymous events during overload", skippedAnonymousEvents);
            skippedAnonymousEvents = 0;
        }
    }
}