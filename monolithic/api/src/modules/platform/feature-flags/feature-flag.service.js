import { getRedis } from "../../../config/redis/redis.js";
import { PlatformSettings } from "../settings/platform-settings.model.js";
import { getPlatformSettings } from "../settings/platform-settings.service.js";
import { validateFeatureUpdate } from "./feature-falg.validator.js";
import { FEATURE_KEYS } from "./feature-flags.constants.js";

const CACHE_KEY = `vaanitube:${process.env.NODE_ENV || "development"}:feature-flags:v1`;
const CACHE_TTL = 5;

// A slow MongoDB read must not overwrite a newer admin change in Redis.
const cacheIfCurrent = `
    local current = redis.call('GET', KEYS[1])
    if current then
        local ok, cached = pcall(cjson.decode, current)
        if ok and type(cached) == 'table' and type(cached.version) == 'number'
            and cached.version > tonumber(ARGV[1]) then
            return current
        end
    end
    redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[3])
    return nil
`;

export async function getFeatureFlags() {
    const settings = await getPlatformSettings();

    return {
        features: settings.features,
        version: settings.version
    };
}

function parseCachedFlags(cached) {
    if (!cached) return null;
    const parsed = JSON.parse(cached);
    if (Number.isSafeInteger(parsed?.version) && parsed.version >= 0 && FEATURE_KEYS.every(key =>
        typeof parsed.features?.[key] === "boolean")) {
        return parsed;
    }
    return null;
}

async function cacheFeatureFlags({ features, version }) {
    try {
        const redis = getRedis();

        if (redis.status === "ready") {
            const newer = await redis.eval(cacheIfCurrent, 1, CACHE_KEY, version,
                JSON.stringify({ features, version }), CACHE_TTL);
            if (newer) return parseCachedFlags(newer) || { features, version };
        }
    } catch {
        // Cache is optional
    }

    return { features, version };
}

export async function getCachedFeatureFlags() {
    try {
        const redis = getRedis();

        if (redis.status === "ready") {
            const cached = parseCachedFlags(await redis.get(CACHE_KEY));
            if (cached) return cached;
        }
    } catch {
        // Fall back to MongoDB
    }

    const settings = await getFeatureFlags();
    return cacheFeatureFlags(settings);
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
            returnDocument: "after",
            runValidators: true
        }
    ).maxTimeMS(2500).lean();

    if (!settings) {
        return null;
    }

    await cacheFeatureFlags(settings);

    return {
        features: settings.features,
        version: settings.version,
        lastChange: settings.lastChange
    };
}