import mongoose from "mongoose";
import os from "node:os";
import { getRedis } from "../../../config/redis/redis.js";
import { drop } from "../../../utils/domaindrop/domaindrop.js";
import { probeDependency } from "./dependency-probe.js";
import { getHttpMetrics } from "../observability/metrics.service.js";
import { envs } from "../../../lib/env.js";

const toMB = bytes => Number((bytes / 1024 / 1024).toFixed(2));

const READINESS_DEPENDENCIES = Object.freeze(["mongodb", "redis"]);
export const DEPENDENCIES = Object.freeze([...READINESS_DEPENDENCIES, "storage"]);

export function createHealthService({ redisPing, cacheMs = 30000, timeoutMs = 2000 }) {
    const checks = {
        async mongodb() {
            if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
                throw new Error("MongoDB disconnected");
            }

            await mongoose.connection.db.command({ ping: 1 }, { timeoutMS: timeoutMs });
        },
        async redis() {
            if (await redisPing() !== "PONG") {
                throw new Error("Invalid Redis response");
            }
        },
        async storage() {

            const spaces = await drop.spaces.get(envs.DOMAINDROP_SPACE_ID, { signal: AbortSignal.timeout(timeoutMs) });
            if (!spaces?.id) throw new Error("Invalid storage response");
        }
    };

    const states = Object.fromEntries(DEPENDENCIES.map(name => [name, {
        expiresAt: 0,
        generation: 0,
        metrics: { successes: 0, failures: 0, transitions: 0, recoveries: 0, totalDurationMs: 0 }
    }]));
    let shuttingDown = false;

    function unavailable(name) {
        return { name, status: "unavailable", latencyMs: 0, checkedAt: new Date().toISOString() };
    }

    function saveResult(name, result) {
        const state = states[name];
        const before = state.result?.status;
        state.result = result;
        state.expiresAt = Date.now() + cacheMs;

        if (before === result.status) return;
        state.metrics.transitions++;
        if (result.status === "unavailable") {
            state.unavailableSince = Date.now();
            console.warn({ type: "dependency.unavailable", dependency: name });
        } else if (before === "unavailable") {
            state.metrics.recoveries++;
            console.log({
                type: "dependency.recovered",
                dependency: name,
                outageDurationMs: Date.now() - state.unavailableSince
            });
        }
    }

    function checkDependency(name, refresh = false) {
        const state = states[name];
        if (shuttingDown) return unavailable(name);
        if (!refresh && Date.now() < state.expiresAt) return state.result;
        if (state.pending) return state.pending;

        // A timed-out probe still owns this slot until the driver settles.
        if (state.inFlight) return unavailable(name);

        const generation = state.generation;
        state.pending = probeDependency(name, () => {
            const operation = Promise.resolve().then(checks[name]);
            state.inFlight = operation;
            const clear = () => { state.inFlight = null; };
            operation.then(clear, clear);
            return operation;
        }, timeoutMs).then(result => {
            state.metrics[result.status === "healthy" ? "successes" : "failures"]++;
            state.metrics.totalDurationMs += result.latencyMs;
            if (shuttingDown) return unavailable(name);
            if (generation !== state.generation) return state.result;

            saveResult(name, result);
            return result;
        }).finally(() => {
            state.pending = null;
        });

        return state.pending;
    }

    function markUnavailable(name) {
        if (shuttingDown || !Object.hasOwn(states, name)) return;
        const state = states[name];
        if (state.result?.status === "unavailable" && !state.pending) return;
        state.generation++;
        saveResult(name, unavailable(name));
    }

    async function checkDependencies(names = READINESS_DEPENDENCIES, requiredNames = names) {
        const dependencies = await Promise.all(names.map(name => checkDependency(name)));
        return {
            ready: !shuttingDown && dependencies.every(dependency =>
                !requiredNames.includes(dependency.name) || dependency.status === "healthy"
            ),
            dependencies,
            checkedAt: dependencies.map(dependency => dependency.checkedAt).sort().at(-1)
        };
    }

    function startMonitoring(redis) {
        const refresh = () => {
            DEPENDENCIES.forEach(name => void checkDependency(name, true));
        };
        const timer = setInterval(refresh, cacheMs);
        timer.unref();

        const connections = [
            [mongoose.connection, "mongodb", "connected", "disconnected"],
            [redis, "redis", "ready", "close"]
        ];
        const removeListeners = connections.map(([connection, name, up, down]) => {
            const disconnected = () => markUnavailable(name);
            const connected = () => {
                states[name].expiresAt = 0;
                void checkDependency(name);
            };
            connection.on(up, connected);
            connection.on(down, disconnected);
            return () => {
                connection.off(up, connected);
                connection.off(down, disconnected);
            };
        });

        refresh();
        return () => {
            shuttingDown = true;
            clearInterval(timer);
            removeListeners.forEach(remove => remove());
        };
    }

    function getSystemHealth() {
        const memory = process.memoryUsage();
        const cpu = process.cpuUsage();

        return {
            process: {
                uptimeSeconds: Math.floor(process.uptime()),
                nodeVersion: process.version,
                pid: process.pid,

                memory: {
                    rssMB: toMB(memory.rss),
                    heapTotalMB: toMB(memory.heapTotal),
                    heapUsedMB: toMB(memory.heapUsed),
                    externalMB: toMB(memory.external)
                },

                cpuTimeMs: {
                    user: cpu.user / 1000,
                    system: cpu.system / 1000
                }
            },

            host: {
                platform: os.platform(),
                cpuCount: os.cpus().length,
                totalMemoryMB: toMB(os.totalmem()),
                freeMemoryMB: toMB(os.freemem()),
                loadAverage: os.loadavg()
            }
        };
    }

    async function getHealth() {
        const dependencyHealth = await checkDependencies(DEPENDENCIES, READINESS_DEPENDENCIES);

        return {
            ...dependencyHealth,
            system: getSystemHealth(),
            metrics: {
                ...getHttpMetrics(),
                dependencyProbes: Object.fromEntries(DEPENDENCIES.map(name => [name, { ...states[name].metrics }]))
            }
        };
    }

    return {
        checkDependency,
        checkDependencies,
        markUnavailable,
        startMonitoring,
        getSystemHealth,
        getHealth
    };
}

export const healthService = createHealthService({
    redisPing: () => {
        const redis = getRedis();
        if (redis.status !== "ready") throw new Error("Redis disconnected");
        return redis.ping();
    }
});
