import { isFeatureEnabled } from "./feature-flag.service.js";
import { FEATURE_KEYS } from "./feature-flags.constants.js";


export function featureGate(feature) {
    if (!FEATURE_KEYS.includes(feature)) {
        throw new Error(
            `Invalid feature gate: ${feature}`
        );
    }

    return async (req, res, next) => {
        try {
            const enabled =await isFeatureEnabled(feature);
            if (!enabled) {
                return res.status(503).json({
                    success: false,
                    code: "FEATURE_DISABLED",
                    message:
                        "This feature is temporarily unavailable."
                });
            }

            return next();

        } catch {
            return res.status(503).json({
                success: false,
                code: "PLATFORM_UNAVAILABLE",
                message:
                    "Service temporarily unavailable."
            });
        }
    };
}