import { startRequest, finishRequest } from "./metrics.service.js";

function getRequestType(req) {
    if (req.method === "OPTIONS") return "other";

    const path = req.path;
    if (/^\/health(?:\/|$)/i.test(path) || /^\/api\/v\d+\/admin\/health(?:\/|$)/i.test(path)) {
        return "monitoring";
    }
    if (/^\/api\/v\d+\/admin(?:\/|$)/i.test(path)) return "admin";
    if (/^\/api(?:\/|$)/i.test(path)) return "publicApi";
    return "other";
}

export function httpMetrics(req, res, next) {
    const startedAt = startRequest(getRequestType(req));
    let recorded = false;

    const record = aborted => {
        if (recorded) return;

        recorded = true;

        finishRequest(
            startedAt,
            res.statusCode,
            aborted
        );
    };

    res.once("finish", () => {
        record(false);
    });

    res.once("close", () => {
        record(!res.writableFinished);
    });

    next();
}