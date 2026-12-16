import { AUDIT_ACTION_KEYS, AUDIT_RESOURCE_KEYS } from "./audit.constants.js";

export function validateAuditQuery(input) {

    if (!input || typeof input !== "object" || Array.isArray(input)) {
        throw new Error("Invalid audit query");
    }

    const allowedKeys = ["actorId", "action", "resource", "resourceId", "requestId", "startAt", "endAt", "limit", "cursor"];


    if (Object.keys(input).some(key => !allowedKeys.includes(key))) {
        throw new Error("Unknown audit query field");
    }

    const { actorId, action, resource, resourceId, requestId, startAt, endAt, limit = "20", cursor } = input;


    // here i validate the query parameters
    for (const value of Object.values(input)) {
        if (typeof value !== "string") {
            throw new Error("Invalid query parameter");
        }
    }

    if (action !== undefined && !AUDIT_ACTION_KEYS.includes(action)) {
        throw new Error("Invalid audit action");
    }

    if (resource !== undefined && !AUDIT_RESOURCE_KEYS.includes(resource)) {
        throw new Error("Invalid audit resource");
    }

    for (const value of [actorId, resourceId, requestId]) {
        if (value !== undefined && (!value.trim() || value.length > 128)) {
            throw new Error("Invalid identifier");
        }
    }

    // here i validate the pagination limit
    const parsedLimit = Number(limit);

    if (!/^\d+$/.test(limit) || !Number.isSafeInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
        throw new Error("Limit must be between 1 and 100");
    }

    // here i validate the date range
    const isoDatePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

    for (const value of [startAt, endAt]) {

        if (value === undefined) continue;
        const date = new Date(value);

        if (!isoDatePattern.test(value) || Number.isNaN(date.getTime()) || date.toISOString() !== value) {
            throw new Error("Invalid date format");
        }
    }

    if (startAt && endAt && new Date(startAt) >= new Date(endAt)) {
        throw new Error("Invalid date range");
    }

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

        if (!isoDatePattern.test(createdAt) || Number.isNaN(date.getTime()) || date.toISOString() !== createdAt || !/^[a-fA-F0-9]{24}$/.test(id)) {
            throw new Error("Invalid cursor value");
        }

        parsedCursor = {
            createdAt: date,
            id
        };
    }

    return {
        actorId,
        action,
        resource,
        resourceId,
        requestId,
        startAt: startAt ? new Date(startAt) : undefined,
        endAt: endAt ? new Date(endAt) : undefined,
        limit: parsedLimit,
        cursor: parsedCursor
    };
}