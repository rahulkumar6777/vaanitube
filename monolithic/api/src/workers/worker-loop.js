// A process-local, non-overlapping worker lifecycle.
export function createWorkerLoop(name, runCycle, { intervalMs, staleAfterMs = intervalMs * 3, logger = console } = {}) {
    if (!Number.isSafeInteger(intervalMs) || intervalMs < 1000) {
        throw new Error("Invalid worker interval");
    }

    let enabled = false;
    let timer = null;
    let active = null;
    let startedAt = null;
    let runningSince = null;
    let lastCompletedAt = null;
    let lastSucceededAt = null;
    let lastOutcome = "not_checked";
    let lastErrorCode = null;

    function getStatus(now = Date.now()) {
        const reference = runningSince ?? lastCompletedAt ?? startedAt;
        return {
            name,
            enabled,
            running: Boolean(active),
            startedAt,
            runningSince,
            lastCompletedAt,
            lastSucceededAt,
            lastOutcome,
            lastErrorCode,
            stale: Boolean(enabled && reference !== null && now - reference > staleAfterMs),
            intervalMs,
            scope: "process"
        };
    }

    async function runOnce() {
        if (active) return active;
        const cycle = async () => {
            runningSince = Date.now();
            try {
                await runCycle();
                lastOutcome = "ready";
                lastSucceededAt = Date.now();
                lastErrorCode = null;
            } catch {
                lastOutcome = "failed";
                lastErrorCode = "WORKER_CYCLE_FAILED";
                logger.error("[WORKER]", name, lastErrorCode);
            } finally {
                lastCompletedAt = Date.now();
                runningSince = null;
            }
            return getStatus();
        };
        active = cycle();
        try {
            return await active;
        } finally {
            active = null;
        }
    }

    async function tick() {
        timer = null;
        if (!enabled) return;
        await runOnce();
        if (enabled && !timer) {
            timer = setTimeout(() => void tick(), intervalMs);
            timer.unref();
        }
    }

    function start() {
        if (enabled) return;
        enabled = true;
        startedAt = Date.now();
        lastCompletedAt = null;
        lastSucceededAt = null;
        lastOutcome = "not_checked";
        lastErrorCode = null;
        void tick();
    }

    async function stop() {
        enabled = false;
        clearTimeout(timer);
        timer = null;
        if (active) await active;
    }

    return { start, stop, runOnce, getStatus };
}
