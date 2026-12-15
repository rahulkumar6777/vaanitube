export function validateMaintenanceUpdate(input) {

    if (!input || typeof input !== "object" || Array.isArray(input)) {
        throw new Error("Invalid maintenance configuration");
    }

    const allowedKeys = [
        "enabled",
        "mode",
        "startAt",
        "endAt",
        "message",
        "reason",
        "version"
    ];

    // here i check if any unknown field is provided
    if (Object.keys(input).some(key => !allowedKeys.includes(key))) {
        throw new Error("Unknown maintenance configuration field");
    }

    const { enabled, mode, startAt, endAt, message, reason, version } = input;

    // common validations
    if (typeof enabled !== "boolean") {
        throw new Error("Invalid enabled value");
    }

    if (!Number.isSafeInteger(version) || version < 0) {
        throw new Error("Invalid version value");
    }

    if (typeof reason !== "string" || reason.trim().length < 5 || reason.length > 500) {
        throw new Error("Invalid reason value");
    }

    if (mode !== undefined && mode !== "full" && mode !== "read-only") {
        throw new Error("Invalid mode value");
    }

    if (message !== undefined && (typeof message !== "string" || message.length > 300)) {
        throw new Error("Invalid message value");
    }

    if (enabled) {

        if (!mode || !startAt || !endAt || !message) {
            throw new Error("When enabled then must send [mode, startAt, endAt, message]");
        }

        if (typeof startAt !== "string" || typeof endAt !== "string") {
            throw new Error("Invalid date format");
        }

        // here i check the dates are in UTC ISO format
        const isoDatePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

        if (!isoDatePattern.test(startAt) || !isoDatePattern.test(endAt)) {
            throw new Error("Dates must be in UTC ISO format");
        }

        const startDate = new Date(startAt);
        const endDate = new Date(endAt);

        if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
            throw new Error("Invalid startAt or endAt value");
        }

        // here i check for invalid calendar dates
        if (startDate.toISOString() !== startAt || endDate.toISOString() !== endAt) {
            throw new Error("Invalid calendar date");
        }

        if (endDate <= startDate) {
            throw new Error("endAt must be greater than startAt");
        }

        const now = new Date();

        if (endDate <= now) {
            throw new Error("endAt cannot be in the past");
        }

        if (!message.trim()) {
            throw new Error("Maintenance message cannot be empty");
        }

    } else {

        if (startAt !== null || endAt !== null) {
            throw new Error("startAt and endAt must be null when maintenance is disabled");
        }
    }

    return true;
}