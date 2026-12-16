import { PlatformSettings } from "./platform-settings.model.js";
import { DEFAULT_FEATURE_FLAGS } from "../feature-flags/feature-flags.constants.js";
import { DEFAULT_MAINTENANCE_FLAGS } from "../maintenance/maintenance.constants.js";

const SETTINGS_ID = "platform";
const QUERY_TIMEOUT_MS = 2500;


export async function initializePlatformSettings() {
    try {
        await PlatformSettings.updateOne(
            {
                _id: SETTINGS_ID
            },
            {
                $setOnInsert: {
                    features: {
                        ...DEFAULT_FEATURE_FLAGS
                    },
                    maintenanceMode: {
                        ...DEFAULT_MAINTENANCE_FLAGS
                    },
                    version: 0
                }
            },
            {
                upsert: true,
                runValidators: true
            }
        ).maxTimeMS(QUERY_TIMEOUT_MS);


        await PlatformSettings.updateOne(
            {
                _id: SETTINGS_ID,
                $or: [
                    { maintenanceMode: { $exists: false } },
                    { maintenanceMode: {} }
                ]
            },
            {
                $set: {
                    maintenanceMode: {
                        ...DEFAULT_MAINTENANCE_FLAGS
                    }
                }
            },
            {
                runValidators: true
            }
        ).maxTimeMS(QUERY_TIMEOUT_MS);

    } catch (error) {
        if (error.code !== 11000) {
            throw error;
        }

        if (!await PlatformSettings.exists({
            _id: SETTINGS_ID
        })) {
            throw error;
        }
    }
}

export async function getPlatformSettings() {
    const settings = await PlatformSettings.findById(SETTINGS_ID).maxTimeMS(QUERY_TIMEOUT_MS).lean();
    if (!settings) {
        throw new Error(
            "Platform settings not initialized"
        );
    }

    return settings;
}