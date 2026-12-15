import express from "express";

import { createHealthController } from "../../../platform/health/health.controller.js";
import { healthService } from "../../../platform/health/health.service.js";
import { requireDependencies } from "../../../platform/health/dependency-gate.middleware.js";
import { createPlatformRouter } from "../../../platform/routes/v1/platform.routes.js";

export function createAdminRouter({ authenticate, requireAdmin, mutationGuards, getActorId }) {
    const router = express.Router();


    const healthController = createHealthController(healthService);

    router.use(requireDependencies("mongodb", "redis"), authenticate, requireAdmin);

    // Health monitoring
    router.get("/health", healthController.details);


    // Platform management
    router.use("/platform", createPlatformRouter({ mutationGuards, getActorId }));

    return router;
}