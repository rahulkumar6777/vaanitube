import mongoose from "mongoose";

import { ALERT_TYPE_KEYS, ALERT_SOURCE_KEYS, ALERT_SEVERITY_KEYS, ALERT_STATUS_KEYS, ALERT_ACTOR_KEYS, ALERT_STATUS_FLAGS } from "./alert.constants.js";

const alertSchema = new mongoose.Schema({

    type: {
        type: String,
        enum: ALERT_TYPE_KEYS,
        required: true,
        immutable: true
    },

    source: {
        type: String,
        enum: ALERT_SOURCE_KEYS,
        required: true,
        immutable: true
    },

    target: {
        type: String,
        required: true,
        maxlength: 128,
        immutable: true
    },

    dedupeKey: {
        type: String,
        required: true,
        maxlength: 300,
        immutable: true
    },

    lastBufferedId: {
        type: String,
        maxlength: 128,
        default: null
    },

    severity: {
        type: String,
        enum: ALERT_SEVERITY_KEYS,
        required: true
    },

    status: {
        type: String,
        enum: ALERT_STATUS_KEYS,
        default: ALERT_STATUS_FLAGS.OPEN,
        required: true
    },

    message: {
        type: String,
        required: true,
        maxlength: 500,
        trim: true
    },

    observations: {
        type: Number,
        default: 1,
        min: 1
    },

    firstSeenAt: {
        type: Date,
        default: Date.now,
        required: true,
        immutable: true
    },

    lastSeenAt: {
        type: Date,
        default: Date.now,
        required: true
    },

    acknowledgedBy: {
        type: String,
        maxlength: 128,
        default: null
    },

    acknowledgedAt: {
        type: Date,
        default: null
    },

    resolvedBy: {
        type: String,
        maxlength: 128,
        default: null
    },

    resolvedByType: {
        type: String,
        enum: ALERT_ACTOR_KEYS,
        default: null
    },

    resolvedAt: {
        type: Date,
        default: null
    },

    resolutionReason: {
        type: String,
        maxlength: 500,
        default: ""
    }

}, {
    strict: "throw",
    timestamps: true,
    collection: "platform_alerts"
});


// here i prevent duplicate active incidents
alertSchema.index(
    { dedupeKey: 1 },
    {
        unique: true,
        partialFilterExpression: {
            resolvedAt: null
        }
    }
);


// A replay after an interrupted commit must not count the same observations twice.
alertSchema.index({ lastBufferedId: 1 }, {
    unique: true,
    partialFilterExpression: { lastBufferedId: { $type: "string" } }
});
alertSchema.index({ resolvedAt: 1, status: 1 });

// here i create indexes for alert listing and filtering
alertSchema.index({
    createdAt: -1,
    _id: -1
});

alertSchema.index({
    status: 1,
    createdAt: -1,
    _id: -1
});

alertSchema.index({
    severity: 1,
    createdAt: -1,
    _id: -1
});

alertSchema.index({
    source: 1,
    createdAt: -1,
    _id: -1
});


export const PlatformAlert = mongoose.model("PlatformAlert", alertSchema);
