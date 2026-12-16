import { SECURITY_EVENT_KEYS, SECURITY_SEVERITY_KEYS } from "./security-event.constants.js";

export function validateSecurityEventQuery(input) {

    if (!input || typeof input !== "object" || Array.isArray(input)) {
        throw new Error("Invalid security event query");
    }

    const allowedKeys = [
        "userId",
        "event",
        "severity",
        "scope",
        "requestId",
        "startAt",
        "endAt",
        "limit",
        "cursor"
    ];

    if (Object.keys(input).some(key => !allowedKeys.includes(key))) {
        throw new Error("Unknown security event query field");
    }

    const {
        userId,
        event,
        severity,
        scope,
        requestId,
        startAt,
        endAt,
        limit = "20",
        cursor
    } = input;


    // here i validate the query parameters
    for (const value of Object.values(input)) {
        if (typeof value !== "string") {
            throw new Error("Invalid query parameter");
        }
    }

    if (event !== undefined && !SECURITY_EVENT_KEYS.includes(event)) {
        throw new Error("Invalid security event");
    }

    if (severity !== undefined && !SECURITY_SEVERITY_KEYS.includes(severity)) {
        throw new Error("Invalid severity value");
    }

    if (scope !== undefined && !["admin", "user"].includes(scope)) {
        throw new Error("Invalid scope value");
    }

    for (const value of [userId, requestId]) {

        if (value !== undefined && (!value.trim() || value.length > 128)) {
            throw new Error("Invalid identifier");
        }
    }


    // here i validate pagination limit
    const parsedLimit = Number(limit);

    if (
        !/^\d+$/.test(limit) ||
        !Number.isSafeInteger(parsedLimit) ||
        parsedLimit < 1 ||
        parsedLimit > 100
    ) {
        throw new Error("Limit must be between 1 and 100");
    }


    // here i validate the date range
    const isoDatePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

    for (const value of [startAt, endAt]) {

        if (value === undefined) continue;

        const date = new Date(value);

        if (
            !isoDatePattern.test(value) ||
            Number.isNaN(date.getTime()) ||
            date.toISOString() !== value
        ) {
            throw new Error("Invalid date format");
        }
    }

    if (startAt && endAt && new Date(startAt) >= new Date(endAt)) {
        throw new Error("Invalid date range");
    }


    // here i validate the cursor
    let parsedCursor = null;

    if (cursor !== undefined) {

        if (!cursor.trim() || cursor.length > 128) {
            throw new Error("Invalid cursor");
        }

        const parts = cursor.split("|");

        if (parts.length !== 2) {
            throw new Error("Invalid cursor format");
        }

        const [createdAt, id] = parts;
        const date = new Date(createdAt);

        if (
            !isoDatePattern.test(createdAt) ||
            Number.isNaN(date.getTime()) ||
            date.toISOString() !== createdAt ||
            !/^[a-fA-F0-9]{24}$/.test(id)
        ) {
            throw new Error("Invalid cursor value");
        }

        parsedCursor = {
            createdAt: date,
            id
        };
    }


    return {
        userId,
        event,
        severity,
        scope,
        requestId,
        startAt: startAt ? new Date(startAt) : undefined,
        endAt: endAt ? new Date(endAt) : undefined,
        limit: parsedLimit,
        cursor: parsedCursor
    };
}