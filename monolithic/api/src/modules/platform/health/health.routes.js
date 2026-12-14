import { Router } from "express";
import { createHealthController } from "./health.controller.js";

export function createHealthRouter(healthService) {
    const router = Router();
    const controller = createHealthController(healthService);

    router.get("/live", controller.liveness);
    router.get("/ready", controller.readiness);

    return router;
}