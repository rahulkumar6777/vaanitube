import { getMaintenanceSettings, isMaintenanceActive } from "./maintenance.service.js";

export function maintenanceGate(operation) {

    const allowedOperations = ["read", "write"];

    if (!allowedOperations.includes(operation)) {
        throw new Error(`Invalid operation: ${operation}`);
    }

    return async function (req, res, next) {

        try {
            const { maintenanceMode } = await getMaintenanceSettings();

            if (!maintenanceMode || typeof maintenanceMode.enabled !== "boolean" || !["full", "read-only"].includes(maintenanceMode.mode)) {
                throw new Error("Invalid maintenance configuration");
            }


            const active = isMaintenanceActive(maintenanceMode)
            if (!active) {
                return next();
            }

            const shouldBlock = maintenanceMode.mode === "full" || (maintenanceMode.mode === "read-only" && operation === "write");


            if (shouldBlock) {

                const retryAfter = Math.max(1, Math.ceil(
                    (new Date(maintenanceMode.endAt).getTime() - Date.now()) / 1000
                ));

                
                res.setHeader("Retry-After", retryAfter);
                res.setHeader("Cache-Control", "no-store");

                return res.status(503).json({
                    success: false,
                    code: "MAINTENANCE_ACTIVE",
                    message: maintenanceMode.message || "VaaniTube is currently under maintenance.",
                    maintenance: {
                        mode: maintenanceMode.mode,
                        endAt: maintenanceMode.endAt,
                    }
                });
            }

            return next();
        } catch (error) {
            res.setHeader("Cache-Control", "no-store");

            return res.status(503).json({
                success: false,
                code: "PLATFORM_UNAVAILABLE",
                message: "Service temporarily unavailable"
            });
        }
    };
}