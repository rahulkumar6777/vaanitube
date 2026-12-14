export function createHealthController(healthService) {
    return {
        liveness(req, res) {
            res.set("Cache-Control", "no-store");
            return res.status(200).json({
                success: true,
                status: "alive"
            });
        },

        async readiness(req, res, next) {
            res.set("Cache-Control", "no-store");
            try {
                const health =
                    await healthService.checkDependencies();

                return res.status(
                    health.ready ? 200 : 503
                ).json({
                    success: health.ready,
                    status: health.ready
                        ? "ready"
                        : "unavailable"
                });

            } catch (error) {
                next(error);
            }
        },

        async details(req, res, next) {
            res.set("Cache-Control", "no-store");
            try {
                const health = await healthService.getHealth();

                return res.status(200).json({
                    success: true,
                    data: health
                });

            } catch (error) {
                next(error);
            }
        }
    };
}