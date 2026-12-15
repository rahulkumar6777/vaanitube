import { PlatformSettings } from "../settings/platform-settings.model.js";
import { getPlatformSettings } from "../settings/platform-settings.service.js";

export async function getMaintenanceSettings() {
    const settings = await getPlatformSettings();

    return {
        maintenanceMode: settings.maintenanceMode,
        version: settings.version
    };
}

export function isMaintenanceActive(maintenanceMode) {
    if (maintenanceMode?.enabled) {

        const startAt = maintenanceMode.startAt ? new Date(maintenanceMode.startAt) : null;
        const endAt = maintenanceMode.endAt ? new Date(maintenanceMode.endAt) : null;


        // here i check the startAt and endAt are valid and endat is greater than startAt
        if (!startAt || !endAt || Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime()) || (endAt <= startAt)) {
            throw new Error("Invalid maintenance configuration");
        }

        const now = new Date();


        if ((now >= startAt) && (now < endAt)) {
            return true;
        }
    }

    return false;
}

export async function updateMaintenanceFlag(input, actorId) {

    if (typeof actorId !== "string" || !actorId || actorId.length > 128) {
        throw new Error("Invalid administrator identity");
    }

    const { enabled, mode, startAt, endAt, message, reason, version } = input;
    const settings = await PlatformSettings.findOneAndUpdate(
        {
            _id: "platform",
            version
        },
        {
            $set: {
                maintenanceMode: {
                    enabled,
                    mode: enabled ? mode : "full",
                    startAt: enabled ? startAt : null,
                    endAt: enabled ? endAt : null,
                    message: enabled ? message.trim() : "",
                    reason: reason.trim(),
                    updateBy: actorId,
                    updateAt: new Date()
                },
                lastChange: {
                    actorId,
                    reason: reason.trim(),
                    at: new Date()
                }
            },

            $inc: {
                version: 1
            }
        },
        {
            returnDocument: "after",
            runValidators: true
        }
    ).maxTimeMS(2500).lean();

    if (!settings) {
        return null;
    }

    return {
        maintenanceMode: settings.maintenanceMode,
        version: settings.version
    }
}