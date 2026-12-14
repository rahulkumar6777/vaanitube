import Redis from 'ioredis';
import { envs } from '../../lib/env.js';


let redis;

export const connectRedis = async () => {
    if (envs.NODE_ENV === 'production') {
        redis = new Redis(`${envs.REDIS_URL}`, {
            enableReadyCheck: true,
            maxRetriesPerRequest: 1,
            connectTimeout: 5000,
            commandTimeout: 5000,
            lazyConnect: true
        });

        await redis.connect();
        console.log("Redis Connected")
        return redis;
    } else {
        redis = new Redis({
            host: envs.REDIS_HOST,
            port: Number(envs.REDIS_PORT),
            enableReadyCheck: true,
            maxRetriesPerRequest: 1,
            connectTimeout: 5000,
            commandTimeout: 5000,
            lazyConnect: true
        });

        await redis.connect();
        console.log("Redis Connected")
        return redis;
    }
}


export function getRedis() {
    if (!redis) {
        throw Error('redis not initalised')
    }
    return redis;
}

export async function disconnectRedis() {
    if (!redis) return;

    try {
        if (redis.status === "ready") {
            await redis.quit();
        }
    } finally {
        redis.disconnect();
        redis = undefined;
    }
}