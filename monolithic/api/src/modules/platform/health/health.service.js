import mongoose from "mongoose";
import os from "node:os";
import { probeDependency } from "./dependency-probe.js";
import { getHttpMetrics } from "../observability/metrics.service.js";

const toMB = bytes => Number((bytes / 1024 / 1024).toFixed(2));

export function createHealthService({ redisPing }) {
    let cachedHealth;
    let pendingCheck;
    let lastCheckedAt = 0;

    async function checkDependencies() {
        if (cachedHealth && Date.now() - lastCheckedAt < 5000) {
            return cachedHealth;
        }

        if (pendingCheck) {
            return pendingCheck;
        }

        pendingCheck = Promise.all([
            probeDependency("mongodb", async () => {
                if (
                    mongoose.connection.readyState !== 1 ||
                    !mongoose.connection.db
                ) {
                    throw new Error("MongoDB disconnected");
                }

                await mongoose.connection.db.command({
                    ping: 1
                });
            }),

            probeDependency("redis", async () => {
                const response = await redisPing();

                if (response !== "PONG") {
                    throw new Error("Invalid Redis response");
                }
            })
        ]).then(dependencies => {
            cachedHealth = {
                ready: dependencies.every(
                    dependency => dependency.status === "healthy"
                ),
                dependencies,
                checkedAt: new Date().toISOString()
            };

            lastCheckedAt = Date.now();

            return cachedHealth;

        }).finally(() => {
            pendingCheck = null;
        });

        return pendingCheck;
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
        const dependencyHealth = await checkDependencies();

        return {
            ...dependencyHealth,
            system: getSystemHealth(),
            metrics: getHttpMetrics()
        };
    }

    return {
        checkDependencies,
        getSystemHealth,
        getHealth
    };
}