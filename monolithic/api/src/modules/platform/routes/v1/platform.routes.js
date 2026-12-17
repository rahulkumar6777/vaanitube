import { Router } from "express";
import { requireDependencies } from "../../health/dependency-gate.middleware.js";
import { createPlatformSettingsController } from "../../settings/platform-settings.controller.js";
import { getAuditLogsController, getAuditLogController } from "../../audit/audit.controller.js";
import { getSecurityEventsController, getSecurityEventController } from "../../security-events/security-event.controller.js";
import { getAdminLegalController, updateLegalController } from "../../legal/controllers/admin-legal.controller.js";
import { registerPlatformMonitoringRoutes } from "./platform-monitoring.routes.js";


export function createPlatformRouter({ mutationGuards = [], getActorId }) {

    const router = Router();
    const controller = createPlatformSettingsController({ getActorId });
    const requireMongo = requireDependencies("mongodb");


    router.get("/features", requireMongo, controller.getFeatures);
    router.patch("/features", ...mutationGuards, requireMongo, controller.updateFeature);


    router.get('/maintenances', requireMongo, controller.getMaintenance);
    router.patch('/maintenances', ...mutationGuards, requireMongo, controller.updateMaintenance);

    // Legal versions
    router.get("/legal/:type", requireMongo, getAdminLegalController);
    router.get("/legal/:type/:id", requireMongo, getAdminLegalController);
    router.patch("/legal/:type", ...mutationGuards, requireMongo, updateLegalController);
    router.post("/legal/:type/:id/restore", ...mutationGuards, requireMongo, updateLegalController);

    // audit logs routes
    router.get("/audit", requireMongo, getAuditLogsController);
    router.get("/audit/:id", requireMongo, getAuditLogController);


    // security events routes
    router.get("/security-events", requireMongo, getSecurityEventsController);
    router.get("/security-events/:id", requireMongo, getSecurityEventController);

    registerPlatformMonitoringRoutes(router, { getActorId, mutationGuards, requireMongo });
    
    return router;
}
