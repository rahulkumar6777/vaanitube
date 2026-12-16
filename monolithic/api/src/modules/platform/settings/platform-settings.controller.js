import { validateFeatureUpdate } from "../feature-flags/feature-falg.validator.js";
import { getFeatureFlags, updateFeatureFlag } from "../feature-flags/feature-flag.service.js";
import { getMaintenanceSettings, isMaintenanceActive, updateMaintenanceFlag } from "../maintenance/maintenance.service.js";
import { validateMaintenanceUpdate } from '../maintenance/maintenance.validator.js';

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
                        message: "Authentication is required to update maintenance."
                    });
                }

                const settings = await updateFeatureFlag(req.body, actorId, req.context);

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
                console.log(error)
                next(error);
            }
        },

        async getMaintenance(req, res, next) {
            try {
                const settings = await getMaintenanceSettings();

                res.set("Cache-Control", "no-store");
                return res.status(200).json({
                    success: true,
                    data: {
                        ...settings,
                        active: isMaintenanceActive(settings.maintenanceMode)
                    }
                });

            } catch (error) {
                next(error);
            }
        },

        async updateMaintenance(req, res, next) {
            try {

                // here i validate input
                try {
                    validateMaintenanceUpdate(req.body);
                } catch (error) {
                    return res.status(400).json({
                        success: false,
                        code: "INVALID_CONFIGURATION",
                        message: error.message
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

                const settings = await updateMaintenanceFlag(req.body, actorId, req.context);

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
                    message: "Maintenance updated successfully.",
                    data: settings
                });

            } catch (error) {
                next(error);
            }
        },
    };
}