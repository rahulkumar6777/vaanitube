import { getCachedFeatureFlags } from "./feature-flag.service.js";
import { FEATURE_KEYS } from "./feature-flags.constants.js";
import { recordFeatureDisabled } from "../observability/metrics.service.js";
import { returnDependencyError } from "../../../utils/errors/errorHandler.js";


export function featureGate(...features) {
    for (const feature of features) {
        if (!FEATURE_KEYS.includes(feature)) {
            throw new Error(`Invalid feature gate: ${feature}`);
        }
    }

    return async (req, res, next) => {
        try {
            const settings = await getCachedFeatureFlags();
            if (features.some(feature => settings.features[feature] !== true)) {
                recordFeatureDisabled();
                return res.status(503).json({
                    success: false,
                    code: "FEATURE_DISABLED",
                    message:
                        "This feature is temporarily unavailable."
                });
            }

            return next();

        } catch (error) {
            if (returnDependencyError(res, error)) return;
            return res.status(503).json({
                success: false,
                code: "PLATFORM_UNAVAILABLE",
                message:
                    "Service temporarily unavailable."
            });
        }
    };
}