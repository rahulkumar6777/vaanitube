import { getRedis } from "../../../config/redis/redis.js";
import { PlatformSettings } from "../settings/platform-settings.model.js";
import { getPlatformSettings } from "../settings/platform-settings.service.js";
import { validateFeatureUpdate } from "../settings/platform-settings.validator.js";
import { FEATURE_KEYS } from "./feature-flags.constants.js";

const CACHE_KEY = `vaanitube:${process.env.NODE_ENV || "development"}:feature-flags:v1`;
const CACHE_TTL = 5;

export async function getFeatureFlags() {
    const settings = await getPlatformSettings();

    return {
        features: settings.features,
        version: settings.version
    };
}

export async function getCachedFeatureFlags() {
    try {
        const redis = getRedis();

        if (redis.status === "ready") {
            const cached = await redis.get(CACHE_KEY);

            if (cached) {
                const parsed = JSON.parse(cached);

                if (Number.isSafeInteger(parsed.version) && parsed.version >= 0 && FEATURE_KEYS.every(key =>
                    typeof parsed.features?.[key] === "boolean")) {
                    return parsed;
                }
            }
        }
    } catch {
        // Fall back to MongoDB
    }

    const settings = await getFeatureFlags();

    try {
        const redis = getRedis();

        if (redis.status === "ready") {
            await redis.set(
                CACHE_KEY,
                JSON.stringify(settings),
                "EX",
                CACHE_TTL
            );
        }
    } catch {
        // Cache is optional
    }

    return settings;
}

export async function isFeatureEnabled(feature) {
    if (!FEATURE_KEYS.includes(feature)) {
        throw new Error(`Unknown feature: ${feature}`);
    }

    const settings = await getPlatformSettings();

    return settings.features[feature] === true;
}

export async function updateFeatureFlag(input, actorId) {
    if (!validateFeatureUpdate(input)) {
        throw new Error("Invalid feature configuration");
    }

    if (
        typeof actorId !== "string" ||
        !actorId ||
        actorId.length > 128
    ) {
        throw new Error("Invalid administrator identity");
    }

    const { feature, enabled, version, reason } = input;
    const settings = await PlatformSettings.findOneAndUpdate(
        {
            _id: "platform",
            version
        },
        {
            $set: {
                [`features.${feature}`]: enabled,

                lastChange: {
                    actorId,
                    reason: reason.trim(),
                    at: new Date()
                }
            },

            $inc: {
                version: 1
            }
        },
        {
            returnOriginal: "after",
            runValidators: true
        }
    ).maxTimeMS(2500).lean();

    if (!settings) {
        return null;
    }

    try {
        const redis = getRedis();

        if (redis.status === "ready") {
            await redis.del(CACHE_KEY);
        }
    } catch {
    }

    return {
        features: settings.features,
        version: settings.version,
        lastChange: settings.lastChange
    };
}