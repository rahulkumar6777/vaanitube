import mongoose from "mongoose";
import { DEFAULT_FEATURE_FLAGS } from "../feature-flags/feature-flags.constants.js";


const featureFlagsSchema = new mongoose.Schema(
    Object.fromEntries(
        Object.entries(DEFAULT_FEATURE_FLAGS).map(
            ([key, value]) => [
                key,
                {
                    type: Boolean,
                    default: value,
                    required: true
                }
            ]
        )
    ),
    {
        _id: false,
        strict: "throw"
    }
);

const maintenanceModeSchema = new mongoose.Schema({
    enabled: {
        type: Boolean,
        required: false
    },
    mode: {
        type: String,
        enum: ["full", "read-only"],
        required: false
    },
    startAt: {
        type: Date,
        required: false,
    },
    endAt: {
        type: Date,
        required: false,
    },
    message: {
        type: String,
        required: false,
        maxlength: 300,
    },
    reason: {
        type: String,
        required: false,
        maxlength: 500,
    },
    updateBy: {
        type: String,
        required: false,
    },
    updateAt: {
        type: Date,
        required: false,
    }

}, {
    _id: false,
    strict: "throw"
});

const platformSettingsSchema = new mongoose.Schema(
    {
        _id: {
            type: String,
            default: "platform"
        },

        features: {
            type: featureFlagsSchema,
            default: () => ({})
        },

        maintenanceMode: {
            type: maintenanceModeSchema,
            default: () => ({})
        },

        version: {
            type: Number,
            default: 0,
            min: 0,
            required: true
        },

        lastChange: {
            actorId: {
                type: String,
                maxlength: 128
            },

            reason: {
                type: String,
                maxlength: 500
            },

            at: Date
        }
    },
    {
        timestamps: true,
        versionKey: false,
        strict: "throw",
        collection: "platform_settings"
    }
);

export const PlatformSettings = mongoose.models.PlatformSettings || mongoose.model("PlatformSettings", platformSettingsSchema);