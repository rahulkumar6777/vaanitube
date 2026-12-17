import { User } from "../identity/models/user.model.js";
import { healthService } from "./health/health.service.js";
import { getMaintenanceSettings, isMaintenanceActive } from "./maintenance/maintenance.service.js";
import { getPublicApiMetrics } from "./observability/metrics.service.js";
import { transporter } from "../../utils/mail/transporter.js";

const activeAdmin = { role: "admin", status: "active", suspendedAt: null, deletedAt: null };

export async function getAdminRecipientIds(session) {
    const admins = await User.find(activeAdmin).select("_id").session(session).maxTimeMS(2500).lean();
    return admins.map(admin => String(admin._id));
}

export async function resolveEmailRecipient({ recipientId, audience }) {
    if (audience !== "admin" || !/^[a-f0-9]{24}$/i.test(recipientId)) return null;
    const admin = await User.findOne({ ...activeAdmin, _id: recipientId }).select("email").maxTimeMS(2500).lean();
    return admin?.email ?? null;
}

// Share health checks with the dependency gates. Never count a cached failure twice.
function dependencyProbe(name) {
    let previous;
    return async () => {
        let result = await healthService.checkDependency(name);
        if (result === previous) result = await healthService.checkDependency(name, true);
        previous = result;
        return result.status === "healthy";
    };
}

export function createHealthAdapters(memoryLimitBytes) {
    return {
        probeMongo: dependencyProbe("mongodb"),
        probeRedis: dependencyProbe("redis"),
        probeStorage: dependencyProbe("storage"),
        probeSmtp: () => transporter.verify(),
        getMetricsSnapshot: getPublicApiMetrics,
        async getMaintenanceActive() {
            const { maintenanceMode } = await getMaintenanceSettings();
            return isMaintenanceActive(maintenanceMode);
        },
        memoryLimitBytes
    };
}
