import { parseListQuery, validateObjectId, validateAlertMutation } from "./alert.validator.js";
import { getAlerts, getDeliveries, getAlertById, getAlertSummary, mutateAlert, getNotificationChannels, queueTestNotification } from "./alert-admin.service.js";

const invalid = res => res.status(400).json({
    success: false, code: "INVALID_QUERY", message: "Invalid request parameters."
});
const ok = (res, data) => res.status(200).json({ success: true, data });

export function createAlertController({ getActorId, createAuditLog, auditActions, getRuntime }) {
    function list(kind, read) {
        return async (req, res, next) => {
            res.set("Cache-Control", "no-store");
            let query;
            try { query = parseListQuery(req.query, kind); }
            catch { return invalid(res); }
            try { return ok(res, await read(query)); }
            catch (error) { return next(error); }
        };
    }

    function mutation(operation) {
        return async (req, res, next) => {
            res.set("Cache-Control", "no-store");
            let id, reason;
            try {
                id = validateObjectId(req.params.id);
                reason = validateAlertMutation(req.body);
            } catch { return invalid(res); }

            try {
                const actorId = getActorId(req);
                if (!actorId) return res.status(401).json({ success: false, code: "AUTHENTICATION_REQUIRED" });
                const result = await mutateAlert({
                    id, operation, reason, actorId: String(actorId), context: req.context,
                    createAuditLog, auditActions
                });
                if (result.missing) return res.status(404).json({ success: false, code: "ALERT_NOT_FOUND" });
                if (result.conflict) return res.status(409).json({ success: false, code: "ALERT_STATE_CONFLICT" });
                return ok(res, result.alert);
            } catch (error) { return next(error); }
        };
    }

    return {
        getAlerts: list("alert", getAlerts),
        getDeliveries: list("delivery", getDeliveries),
        async detail(req, res, next) {
            res.set("Cache-Control", "no-store");
            let id;
            try { id = validateObjectId(req.params.id); }
            catch { return invalid(res); }
            try {
                const alert = await getAlertById(id);
                if (!alert) return res.status(404).json({ success: false, code: "ALERT_NOT_FOUND" });
                return ok(res, alert);
            } catch (error) { return next(error); }
        },
        async summary(req, res, next) {
            res.set("Cache-Control", "no-store");
            try { return ok(res, await getAlertSummary()); }
            catch (error) { return next(error); }
        },
        workers(req, res) {
            res.set("Cache-Control", "no-store");
            const runtime = getRuntime(req);
            if (!runtime) return res.status(503).json({ success: false, code: "WORKERS_NOT_INITIALIZED" });
            return ok(res, runtime.getStatus());
        },
        async channels(req, res, next) {
            res.set("Cache-Control", "no-store");
            try { return ok(res, await getNotificationChannels()); }
            catch (error) { return next(error); }
        },
        async testNotification(req, res, next) {
            res.set("Cache-Control", "no-store");
            const body = req.body;
            if (!body || typeof body !== "object" || Array.isArray(body) ||
                Object.keys(body).some(key => !["channel", "reason"].includes(key)) ||
                !["discord", "email"].includes(body.channel)) return invalid(res);
            let reason;
            try { reason = validateAlertMutation({ reason: body.reason }); }
            catch { return invalid(res); }
            try {
                const actorId = getActorId(req);
                if (!actorId) return res.status(401).json({ success: false, code: "AUTHENTICATION_REQUIRED" });
                const result = await queueTestNotification({
                    channel: body.channel, actorId: String(actorId), context: req.context, reason,
                    createAuditLog, auditActions
                });
                if (result.limited) return res.set("Retry-After", "60").status(429).json({ success: false, code: "TEST_RATE_LIMITED" });
                return res.status(202).json({ success: true, data: result });
            } catch (error) {
                if (error.code === 11000 && error.keyPattern?.dedupeKey === 1) {
                    return res.set("Retry-After", "60").status(429).json({ success: false, code: "TEST_RATE_LIMITED" });
                }
                return next(error);
            }
        },
        acknowledge: mutation("acknowledge"),
        resolve: mutation("resolve")
    };
}
