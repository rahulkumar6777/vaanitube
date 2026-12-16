import { getRedis } from "../../../config/redis/redis.js";
import { PlatformSettings } from "../settings/platform-settings.model.js";
import { getPlatformSettings } from "../settings/platform-settings.service.js";
import { validateFeatureUpdate } from "./feature-falg.validator.js";
import { FEATURE_KEYS } from "./feature-flags.constants.js";
import { createAuditLog } from "../audit/audit.service.js";
import { AUDIT_ACTION_FLAGS, AUDIT_RESOURCES_FLAGS, AUDIT_ACTOR_TYPES } from "../audit/audit.constants.js";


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

export async function updateFeatureFlag(input, actorId, context) {

    if (typeof actorId !== "string" || !actorId || actorId.length > 128) {
        throw new Error("Invalid administrator identity");
    }

    const { feature, enabled, reason, version } = input;

    const settings = await PlatformSettings.db.transaction(async (session) => {

        // here i get the previous platform settings
        const previousSettings = await PlatformSettings.findOne({
            _id: "platform",
            version
        }).session(session).maxTimeMS(2500).lean();

        if (!previousSettings) {
            return null;
        }


        // here i update the feature flag
        const updatedSettings = await PlatformSettings.findOneAndUpdate(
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
                runValidators: true,
                session
            }
        ).maxTimeMS(2500).lean();


        if (!updatedSettings) {
            return null;
        }


        // here i create the audit log with previous and updated values
        await createAuditLog({
            requestId: context.requestId,
            actorId,
            actorType: AUDIT_ACTOR_TYPES.ADMIN,

            action: AUDIT_ACTION_FLAGS.FEATURE_UPDATED,
            resource: AUDIT_RESOURCES_FLAGS.FEATURE_FLAG,
            resourceId: feature,

            before: {
                enabled: previousSettings.features[feature],
                version: previousSettings.version
            },

            after: {
                enabled: updatedSettings.features[feature],
                version: updatedSettings.version
            },

            reason: reason.trim(),
            ipAddress: context.ipAddress,
            userAgent: context.userAgent

        }, session);

        return updatedSettings;

    }, {
        readPreference: "primary",
        readConcern: {
            level: "snapshot"
        },
        writeConcern: {
            w: "majority"
        }
    });


    if (!settings) {
        return null;
    }

    // here invalidate your existing redis feature flags cache
    await cacheFeatureFlags(settings);

    return {
        features: settings.features,
        version: settings.version,
        lastChange: settings.lastChange
    };
}