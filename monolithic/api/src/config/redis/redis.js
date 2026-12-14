import Redis from "ioredis";
import { envs } from "../../lib/env.js";
import { DependencyError } from "../../utils/errors/dependency-error.js";

let redis;

export const connectRedis = async () => {
    const options = {
        enableReadyCheck: true,
        enableOfflineQueue: false,
        autoResendUnfulfilledCommands: false,
        maxRetriesPerRequest: 0,
        connectTimeout: 5000,
        commandTimeout: 5000,
        socketTimeout: 8000,
        lazyConnect: true,
        retryStrategy: attempt => Math.min(attempt * 100, 3000)
    };

    redis = envs.NODE_ENV === "production" ? new Redis(envs.REDIS_URL, options) : new Redis({ ...options, host: envs.REDIS_HOST, port: Number(envs.REDIS_PORT) });

    redis.on("error", () => { });
    await redis.connect();
    return redis;
};

export function getRedis() {
    if (!redis) throw new DependencyError("redis", "connection-lost");
    return redis;
}

export async function disconnectRedis() {
    if (!redis) return;
    try {
        if (redis.status === "ready") await redis.quit();
    } finally {
        redis.disconnect();
        redis = undefined;
    }
}
