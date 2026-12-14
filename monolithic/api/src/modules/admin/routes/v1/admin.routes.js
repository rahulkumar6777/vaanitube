import express from "express";

import { getRedis } from "../../../../config/redis/redis.js";

import { createHealthController } from "../../../platform/health/health.controller.js";
import { createHealthService } from "../../../platform/health/health.service.js";
import { createPlatformRouter } from "../../../platform/routes/v1/platform.routes.js";

export function createAdminRouter({ authenticate, requireAdmin, mutationGuards, getActorId }) {
    const router = express.Router();


    const healthService = createHealthService({
        redisPing: () => getRedis().ping()
    });
    const healthController = createHealthController(healthService);


    // Health monitoring
    router.get("/health", authenticate, requireAdmin, healthController.details);


    // Platform management
    router.use("/platform", createPlatformRouter({ mutationGuards, getActorId }));

    return router;
}