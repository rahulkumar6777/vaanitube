// No new database client. Inject probes from Phase 1/2.5.
// Each database/SMTP probe must enforce a bounded timeout at driver level.
export function createMonitoringRules({
    probeMongo,
    probeRedis,
    probeStorage,
    probeSmtp,
    getMetricsSnapshot,
    getMaintenanceActive,
    getNotificationWorkerStatus,
    memoryLimitBytes,
    instanceId = "primary",
    minRequests = 20,
    errorRateThreshold = 0.1,
    averageLatencyThresholdMs = 1000,
    smtpIntervalMs = 120000
}) {
    if (typeof probeMongo !== "function" || typeof probeRedis !== "function") {
        throw new Error("MongoDB and Redis health adapters are required");
    }
    if (!/^[a-zA-Z0-9._-]{1,128}$/.test(instanceId)) throw new Error("Invalid instance ID");

    let previousMetrics = null;
    let nextSmtpAt = 0;

    function observation(type, source, target, severity, state, message, threshold = 2) {
        return { type, source, target, severity, state, message, threshold };
    }

    async function dependency(source, probe) {
        let state = "unknown";
        if (typeof probe === "function") {
            try {
                const result = await probe();
                state = result === true ? "healthy" : result === false ? "failing" : "unknown";
            } catch {
                state = "failing";
            }
        }
        return observation("dependency_unavailable", source, "primary", "critical", state,
            source.toUpperCase() + " failed its dependency health check.");
    }

    async function metrics() {
        let errorState = "unknown";
        let latencyState = "unknown";
        if (typeof getMetricsSnapshot === "function") {
            try {
                const value = await getMetricsSnapshot();
                if (value && ["requests", "serverErrors", "totalDurationMs"].every(key =>
                    Number.isFinite(value[key]) && value[key] >= 0)) {
                    if (previousMetrics) {
                        const requests = value.requests - previousMetrics.requests;
                        const errors = value.serverErrors - previousMetrics.serverErrors;
                        const duration = value.totalDurationMs - previousMetrics.totalDurationMs;
                        if (requests >= minRequests && errors >= 0 && errors <= requests && duration >= 0) {
                            errorState = errors / requests >= errorRateThreshold ? "failing" : "healthy";
                            latencyState = duration / requests >= averageLatencyThresholdMs ? "failing" : "healthy";
                        }
                    }
                    previousMetrics = { ...value };
                } else previousMetrics = null;
            } catch {
                previousMetrics = null;
            }
        }
        return [
            observation("high_error_rate", "api", instanceId, "warning", errorState,
                "Recent API server-error rate exceeded the configured threshold."),
            observation("high_latency", "api", instanceId, "warning", latencyState,
                "Recent mean API response time exceeded the configured threshold.")
        ];
    }

    async function maintenance() {
        let state = "unknown";
        if (typeof getMaintenanceActive === "function") {
            try {
                const value = await getMaintenanceActive();
                state = value === true ? "failing" : value === false ? "healthy" : "unknown";
            } catch { /* unknown is not a recovery */ }
        }
        return observation("maintenance_active", "maintenance", "platform", "info", state,
            "Scheduled platform maintenance is active.", 1);
    }

    function worker() {
        const status = getNotificationWorkerStatus?.();
        const known = status?.enabled && status.lastOutcome !== "not_checked";
        return [
            observation("worker_failed", "worker", "notification-worker", "warning",
                !known ? "unknown" : status.lastOutcome === "failed" ? "failing" : "healthy",
                "The notification worker reported a failed cycle."),
            observation("worker_stale", "worker", "notification-worker", "warning",
                !status?.enabled ? "unknown" : status.stale ? "failing" : "healthy",
                "The notification worker heartbeat is stale.")
        ];
    }

    return async function collectObservations() {
        const smtpDue = typeof probeSmtp === "function" && Date.now() >= nextSmtpAt;
        if (smtpDue) nextSmtpAt = Date.now() + smtpIntervalMs;
        const [mongo, redis, storage, smtp, api] = await Promise.all([
            dependency("mongodb", probeMongo),
            dependency("redis", probeRedis),
            probeStorage ? dependency("storage", probeStorage) : null,
            smtpDue ? dependency("smtp", probeSmtp) : null,
            metrics()
        ]);
        // Do not access Mongo-backed settings while the database probe fails.
        const maintenanceResult = mongo.state === "healthy"
            ? await maintenance()
            : observation("maintenance_active", "maintenance", "platform", "info",
                "unknown", "Scheduled platform maintenance is active.", 1);

        const memoryState = Number.isFinite(memoryLimitBytes) && memoryLimitBytes > 0
            ? process.memoryUsage().rss >= memoryLimitBytes ? "failing" : "healthy"
            : "unknown";

        return [
            mongo, redis, ...(storage ? [storage] : []), ...(smtp ? [smtp] : []), ...api,
            observation("high_memory_usage", "process", instanceId, "warning", memoryState,
                "API process RSS exceeded the configured memory threshold."),
            maintenanceResult, ...worker()
        ];
    };
}
