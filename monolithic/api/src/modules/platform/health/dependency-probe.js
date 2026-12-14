import { performance } from "node:perf_hooks";

export async function probeDependency(name, check, timeoutMs = 2000) {
    const startedAt = performance.now();
    let timer;
    try {
        await Promise.race([
            Promise.resolve().then(check),

            new Promise((_, reject) => {
                timer = setTimeout(() => {
                    reject(new Error("Dependency timeout"));
                }, timeoutMs);
            })
        ]);

        return {
            name,
            status: "healthy",
            latencyMs: Math.round(
                performance.now() - startedAt
            ),
            checkedAt: new Date().toISOString()
        };

    } catch {
        return {
            name,
            status: "unavailable",
            latencyMs: Math.round(
                performance.now() - startedAt
            ),
            checkedAt: new Date().toISOString()
        };

    } finally {
        clearTimeout(timer);
    }
}