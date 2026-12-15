import express from "express";

import { createHealthController } from "../../../platform/health/health.controller.js";
import { healthService } from "../../../platform/health/health.service.js";
import { requireDependencies } from "../../../platform/health/dependency-gate.middleware.js";
import { createPlatformRouter } from "../../../platform/routes/v1/platform.routes.js";
import { authLimit } from "../../../../middleware/auth.middleware.js";
import { loginValidator } from "../../../identity/validators/login.validator.js";
import { adminAuthGuard, adminLogin, adminRefresh, adminLogout } from "../../controllers/admin-auth.controller.js";

export function createAdminRouter({ authenticate, requireAdmin, mutationGuards, getActorId }) {
    const router = express.Router();


    const healthController = createHealthController(healthService);

    const requireAccounts = requireDependencies("mongodb", "redis");

    router.use("/auth", adminAuthGuard, ...mutationGuards);
    router.post("/auth/login", requireAccounts, authLimit("login", 40, 900), loginValidator, authLimit("email", 10, 900, true), adminLogin);
    router.post("/auth/refresh/token", requireAccounts, authLimit("refresh", 60, 60), adminRefresh);
    router.post("/auth/logout", requireDependencies("redis"), authLimit("logout", 30, 60), adminLogout);

    router.use(requireAccounts, authenticate, requireAdmin);

    // Health monitoring
    router.get("/health", healthController.details);


    // Platform management
    router.use("/platform", createPlatformRouter({ mutationGuards, getActorId }));

    return router;
}
