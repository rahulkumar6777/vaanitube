import { createAlertController } from "../../alerts/alert.controller.js";
import { createAuditLog } from "../../audit/audit.service.js";
import { AUDIT_ACTION_FLAGS, AUDIT_RESOURCES_FLAGS } from "../../audit/audit.constants.js";
import { authLimit } from "../../../../middleware/auth.middleware.js";

export function registerPlatformMonitoringRoutes(router, { getActorId, mutationGuards, requireMongo }) {
    const controller = createAlertController({
        getActorId,
        createAuditLog,
        getRuntime: req => req.app.locals.platformRuntime,
        auditActions: {
            acknowledge: AUDIT_ACTION_FLAGS.ALERT_ACKNOWLEDGED,
            resolve: AUDIT_ACTION_FLAGS.ALERT_RESOLVED,
            resource: AUDIT_RESOURCES_FLAGS.PLATFORM_ALERT,
            testNotification: AUDIT_ACTION_FLAGS.NOTIFICATION_TEST_REQUESTED,
            notificationResource: AUDIT_RESOURCES_FLAGS.NOTIFICATION
        }
    });

    router.get("/alerts/summary", requireMongo, controller.summary);
    router.get("/alerts", requireMongo, controller.getAlerts);
    router.get("/alerts/:id", requireMongo, controller.detail);
    router.patch("/alerts/:id/acknowledge", ...mutationGuards, requireMongo, controller.acknowledge);
    router.patch("/alerts/:id/resolve", ...mutationGuards, requireMongo, controller.resolve);

    router.get("/workers", controller.workers);
    router.get("/notification-deliveries", requireMongo, controller.getDeliveries);
    router.get("/notification-channels", requireMongo, controller.channels);
    router.post("/notification-channels/test", ...mutationGuards, requireMongo,
        authLimit("notification-test", 10, 60), controller.testNotification);
}
