import { FEATURE_KEYS } from "../feature-flags/feature-flags.constants.js";

export function validateFeatureUpdate(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
        return false;
    }

    const allowedKeys = [
        "feature",
        "enabled",
        "version",
        "reason"
    ];

    if (Object.keys(input).some(key => !allowedKeys.includes(key))) {
        return false;
    }

    return (
        FEATURE_KEYS.includes(input.feature) &&
        typeof input.enabled === "boolean" &&
        Number.isSafeInteger(input.version) &&
        input.version >= 0 &&
        typeof input.reason === "string" &&
        input.reason.trim().length >= 5 &&
        input.reason.length <= 500
    );
}