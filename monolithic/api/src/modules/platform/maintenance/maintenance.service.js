import { AUDIT_ACTION_FLAGS, AUDIT_ACTOR_TYPES, AUDIT_RESOURCES_FLAGS } from "../audit/audit.constants.js";
import { createAuditLog } from "../audit/audit.service.js";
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

export async function updateMaintenanceFlag(input, actorId , context) {

    if (typeof actorId !== "string" || !actorId || actorId.length > 128) {
        throw new Error("Invalid administrator identity");
    }

    const { enabled, mode, startAt, endAt, message, reason, version } = input;

    const settings = await PlatformSettings.db.transaction(async (session) => {

        // here i get the previous platform settings
        const previousSettings = await PlatformSettings.findOne({
            _id: "platform",
            version
        }).session(session).maxTimeMS(2500).lean();

        if (!previousSettings) {
            return null;
        }


        // here i update the feature flag
        const updatedSettings = await PlatformSettings.findOneAndUpdate(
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
                runValidators: true,
                session
            }
        ).maxTimeMS(2500).lean();


        if (!updatedSettings) {
            return null;
        }


        // here i create the audit log with previous and updated values
        await createAuditLog({
            requestId: context.requestId,
            actorId,
            actorType: AUDIT_ACTOR_TYPES.ADMIN,

            action: AUDIT_ACTION_FLAGS.MAINTENANCE_UPDATED,
            resource: AUDIT_RESOURCES_FLAGS.MAINTENANCE,
            resourceId: "platform",

            before: {
                enabled: previousSettings.maintenanceMode[feature],
                version: previousSettings.version
            },

            after: {
                enabled: updatedSettings.maintenanceMode[feature],
                version: updatedSettings.version
            },

            reason: reason.trim(),
            ipAddress: context.ipAddress,
            userAgent: context.userAgent

        }, session);

        return updatedSettings;

    }, {
        readPreference: "primary",
        readConcern: {
            level: "snapshot"
        },
        writeConcern: {
            w: "majority"
        }
    });

    if (!settings) {
        return null;
    }

    return {
        maintenanceMode: settings.maintenanceMode,
        version: settings.version
    }
}