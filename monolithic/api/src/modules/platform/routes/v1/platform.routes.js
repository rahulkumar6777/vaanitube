import { Router } from "express";
import { createPlatformSettingsController } from "../../settings/platform-settings.controller.js";

export function createPlatformRouter({ mutationGuards = [], getActorId }) {
    
    const router = Router();
    const controller = createPlatformSettingsController({ getActorId });


    router.get("/features", controller.getFeatures);
    router.patch("/features", ...mutationGuards, controller.updateFeature);

    return router;
}