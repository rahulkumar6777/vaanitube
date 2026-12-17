import { createWorkerLoop } from "./worker-loop.js";

export function createPlatformWorker({ monitoringService, intervalMs = 30000, logger = console }) {
    const loop = createWorkerLoop("platform-worker", monitoringService.runCycle, {
        intervalMs,
        staleAfterMs: Math.max(180000, intervalMs * 3),
        logger
    });
    return {
        ...loop,
        getStatus: () => ({ ...loop.getStatus(), ...monitoringService.getStatus() })
    };
}
