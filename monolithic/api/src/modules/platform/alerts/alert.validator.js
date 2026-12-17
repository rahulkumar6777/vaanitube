import { ALERT_TYPE_KEYS, ALERT_SOURCE_KEYS, ALERT_SEVERITY_KEYS, ALERT_STATUS_KEYS } from "./alert.constants.js";
import { NOTIFICATION_CHANNEL_KEYS, NOTIFICATION_STATUS_KEYS } from "../../notifications/notification.constants.js";

export function validateObjectId(value) {
    if (typeof value !== "string" || !/^[a-f0-9]{24}$/i.test(value)) {
        throw new Error("Invalid identifier");
    }
    return value;
}

function parseDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) {
        throw new Error("Use UTC ISO dates");
    }
    const date = new Date(value);
    if (Number.isNaN(+date) || date.toISOString() !== value) throw new Error("Invalid date");
    return date;
}

export function parseListQuery(input, kind = "alert") {
    const enums = kind === "alert"
        ? { type: ALERT_TYPE_KEYS, source: ALERT_SOURCE_KEYS, severity: ALERT_SEVERITY_KEYS, status: ALERT_STATUS_KEYS }
        : { channel: NOTIFICATION_CHANNEL_KEYS, status: NOTIFICATION_STATUS_KEYS };
    const allowed = [...Object.keys(enums), "limit", "cursor", "startAt", "endAt",
        ...(kind === "delivery" ? ["alertId"] : ["target"])];
    const filter = {};

    for (const [key, value] of Object.entries(input)) {
        if (!allowed.includes(key) || typeof value !== "string") throw new Error("Invalid query field");
    }

    for (const [key, values] of Object.entries(enums)) {
        if (input[key] !== undefined) {
            if (!values.includes(input[key])) throw new Error("Invalid filter");
            filter[key] = input[key];
        }
    }
    if (input.target !== undefined) {
        if (!/^[a-zA-Z0-9._-]{1,128}$/.test(input.target)) throw new Error("Invalid target");
        filter.target = input.target;
    }
    if (input.alertId !== undefined) filter.alertId = validateObjectId(input.alertId);

    if (input.startAt !== undefined || input.endAt !== undefined) {
        filter.createdAt = {};
        if (input.startAt !== undefined) filter.createdAt.$gte = parseDate(input.startAt);
        if (input.endAt !== undefined) filter.createdAt.$lt = parseDate(input.endAt);
        if (filter.createdAt.$gte && filter.createdAt.$lt && filter.createdAt.$gte >= filter.createdAt.$lt) {
            throw new Error("Invalid date range");
        }
    }

    const rawLimit = input.limit ?? "20";
    if (!/^\d{1,3}$/.test(rawLimit)) throw new Error("Invalid limit");
    const limit = Number(rawLimit);
    if (limit < 1 || limit > 100) throw new Error("Invalid limit");

    if (input.cursor !== undefined) {
        if (input.cursor.length > 100) throw new Error("Invalid cursor");
        const parts = input.cursor.split("|");
        if (parts.length !== 2) throw new Error("Invalid cursor");
        const date = parseDate(parts[0]);
        const id = validateObjectId(parts[1]);
        filter.$or = [
            { createdAt: { $lt: date } },
            { createdAt: date, _id: { $lt: id } }
        ];
    }

    return { filter, limit };
}

export function validateAlertMutation(input) {
    if (!input || typeof input !== "object" || Array.isArray(input) ||
        Object.keys(input).some(key => key !== "reason") ||
        typeof input.reason !== "string" || input.reason.trim().length < 5 ||
        input.reason.length > 500) {
        throw new Error("Invalid alert mutation");
    }
    return input.reason.trim();
}
