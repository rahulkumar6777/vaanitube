import { getFeatureFlags, updateFeatureFlag } from "../feature-flags/feature-flag.service.js";
import { validateFeatureUpdate } from "./platform-settings.validator.js";

export function createPlatformSettingsController({ getActorId }) {
    return {
        async getFeatures(req, res, next) {
            try {
                const settings = await getFeatureFlags();

                res.set("Cache-Control", "no-store");
                return res.status(200).json({
                    success: true,
                    data: settings
                });

            } catch (error) {
                next(error);
            }
        },

        async updateFeature(req, res, next) {
            try {
                if (!validateFeatureUpdate(req.body)) {
                    return res.status(400).json({
                        success: false,
                        code: "INVALID_CONFIGURATION",
                        message: "Invalid feature configuration."
                    });
                }

                const actorId = getActorId(req);
                if (!actorId) {
                    return res.status(401).json({
                        success: false,
                        code: "AUTHENTICATION_REQUIRED",
                        message: "Authentication is required to update features."
                    });
                }

                const settings = await updateFeatureFlag(req.body, actorId);

                if (!settings) {
                    return res.status(409).json({
                        success: false,
                        code: "VERSION_CONFLICT",
                        message:
                            "Settings changed. Refresh before saving."
                    });
                }

                return res.status(200).json({
                    success: true,
                    message: "Feature updated successfully.",
                    data: settings
                });

            } catch (error) {
                next(error);
            }
        }
    };
}