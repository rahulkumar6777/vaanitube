import { randomUUID } from "node:crypto";

export function requestContext(req, res, next) {

    // here first i generate a random unique id;
    const requestId = randomUUID();

    req.requestId = requestId;
    res.setHeader("X-Request-ID", requestId);

    const ipAddress = req.ip;
    const userAgent = (req.get("user-agent") || "").slice(0, 512);

    req.context = {
        requestId,
        scope: /^\/api\/v\d+\/admin(?:\/|$)/i.test(req.path) ? "admin" : "user",
        ipAddress,
        userAgent,
        requestTime: new Date().toISOString()
    };

    next();

};