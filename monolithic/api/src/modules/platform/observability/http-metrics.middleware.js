import { startRequest, finishRequest } from "./metrics.service.js";

export function httpMetrics(req, res, next) {
    const startedAt = startRequest();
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