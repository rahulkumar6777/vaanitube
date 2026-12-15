import { Router } from "express";
import { requireDependencies } from "../../health/dependency-gate.middleware.js";
import { createPlatformSettingsController } from "../../settings/platform-settings.controller.js";

export function createPlatformRouter({ mutationGuards = [], getActorId }) {

    const router = Router();
    const controller = createPlatformSettingsController({ getActorId });
    const requireMongo = requireDependencies("mongodb");


    router.get("/features", requireMongo, controller.getFeatures);
    router.patch("/features", ...mutationGuards, requireMongo, controller.updateFeature);
    router.get('/maintenances', requireMongo, controller.getMaintenance);
    router.patch('/maintenances', ...mutationGuards, requireMongo, controller.updateMaintenance);
    return router;
}