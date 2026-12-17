import { performance } from "node:perf_hooks";

const metrics = {
    totalRequests: 0,
    activeRequests: 0,
    completedRequests: 0,
    successfulRequests: 0,
    redirects: 0,
    clientErrors: 0,
    serverErrors: 0,
    rateLimited: 0,
    abortedRequests: 0,
    dependencyRejectedRequests: 0,
    featureDisabledRequests: 0,
    totalDurationMs: 0,
    maximumDurationMs: 0
};

const publicApi = { requests: 0, serverErrors: 0, totalDurationMs: 0 };

export function getPublicApiMetrics() {
    return { ...publicApi };
}

const requestsByType = {
    publicApi: 0,
    admin: 0,
    monitoring: 0,
    other: 0
};

export function startRequest(type = "other") {
    metrics.totalRequests++;
    metrics.activeRequests++;
    requestsByType[type]++;

    return performance.now();
}

export function finishRequest(startedAt, statusCode, aborted = false, type = "other") {
    const duration = performance.now() - startedAt;

    metrics.activeRequests--;

    if (aborted) {
        metrics.abortedRequests++;
        return;
    }

    if (type === "publicApi") {
        publicApi.requests++;
        publicApi.totalDurationMs += duration;
        if (statusCode >= 500) publicApi.serverErrors++;
    }

    metrics.completedRequests++;
    metrics.totalDurationMs += duration;
    metrics.maximumDurationMs = Math.max(
        metrics.maximumDurationMs,
        duration
    );

    if (statusCode >= 500) {
        metrics.serverErrors++;
    } else if (statusCode >= 400) {
        metrics.clientErrors++;
    } else if (statusCode >= 300) {
        metrics.redirects++;
    } else if (statusCode >= 200) {
        metrics.successfulRequests++;
    }
    
    if (statusCode === 429) {
        metrics.rateLimited++;
    }
}

export function recordDependencyRejection() {
    metrics.dependencyRejectedRequests++;
}

export function recordFeatureDisabled() {
    metrics.featureDisabledRequests++;
}

export function getHttpMetrics() {
    const completed = metrics.completedRequests;

    return {
        ...metrics,
        requestsByType: { ...requestsByType },
        averageResponseTimeMs: completed ? Number((metrics.totalDurationMs / completed).toFixed(2)) : 0,
        serverErrorRate: completed ? Number((metrics.serverErrors / completed * 100).toFixed(2)) : 0,
        uptimeSeconds: Math.floor(process.uptime()),
        scope: "current-process",
        timestamp: new Date().toISOString()
    };
}
