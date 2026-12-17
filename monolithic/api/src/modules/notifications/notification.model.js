import mongoose from "mongoose";
import { NOTIFICATION_CHANNEL_KEYS, NOTIFICATION_TYPE_KEYS, NOTIFICATION_AUDIENCE_KEYS, NOTIFICATION_STATUS_KEYS, NOTIFICATION_SEVERITY_KEYS, NOTIFICATION_STATUS_FLAGS, NOTIFICATION_DEFAULTS } from "./notification.constants.js";


// here i define the notification content
const notificationPayloadSchema = new mongoose.Schema({

    title: {
        type: String,
        required: true,
        maxlength: 200,
        trim: true
    },

    message: {
        type: String,
        required: true,
        maxlength: 2000,
        trim: true
    },

    severity: {
        type: String,
        enum: NOTIFICATION_SEVERITY_KEYS,
        required: true
    },

    occurredAt: {
        type: Date,
        required: true
    }

}, {
    _id: false,
    strict: "throw"
});


// here i define notification delivery details
const notificationSchema = new mongoose.Schema({

    notificationId: {
        type: String,
        required: true,
        maxlength: 200,
        immutable: true
    },

    alertId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "PlatformAlert",
        default: null,
        immutable: true
    },

    type: {
        type: String,
        enum: NOTIFICATION_TYPE_KEYS,
        required: true,
        immutable: true
    },

    channel: {
        type: String,
        enum: NOTIFICATION_CHANNEL_KEYS,
        required: true,
        immutable: true
    },

    audience: {
        type: String,
        enum: NOTIFICATION_AUDIENCE_KEYS,
        required: true,
        immutable: true
    },

    recipientId: {
        type: String,
        required: true,
        maxlength: 128,
        immutable: true
    },

    dedupeKey: {
        type: String,
        required: true,
        match: /^[a-f0-9]{64}$/,
        immutable: true
    },

    payload: {
        type: notificationPayloadSchema,
        required: true,
        immutable: true
    },

    status: {
        type: String,
        enum: NOTIFICATION_STATUS_KEYS,
        default: NOTIFICATION_STATUS_FLAGS.PENDING,
        required: true
    },

    attempts: {
        type: Number,
        default: 0,
        min: 0
    },

    maxAttempts: {
        type: Number,
        default: NOTIFICATION_DEFAULTS.MAX_ATTEMPTS,
        min: 1,
        max: 10
    },

    nextAttemptAt: {
        type: Date,
        default: Date.now
    },

    lastAttemptAt: {
        type: Date,
        default: null
    },

    sentAt: {
        type: Date,
        default: null
    },

    lastErrorCode: {
        type: String,
        maxlength: 100,
        default: ""
    },

    claimToken: {
        type: String,
        maxlength: 128,
        default: null
    },

    leaseUntil: {
        type: Date,
        default: null
    }

}, {
    strict: "throw",
    timestamps: true,
    collection: "notification_deliveries"
});


// here i prevent duplicate notification deliveries
notificationSchema.index({ dedupeKey: 1 }, { unique: true });


// here i find pending notifications for the worker
notificationSchema.index({ status: 1, nextAttemptAt: 1, _id: 1 });


// here i find interrupted notification deliveries
notificationSchema.index({ status: 1, leaseUntil: 1 });


// here i find notifications related to an alert
notificationSchema.index({ alertId: 1, createdAt: -1 });
notificationSchema.index({ notificationId: 1 });


// here i support notification history pagination
notificationSchema.index({ createdAt: -1, _id: -1 });
notificationSchema.index({ channel: 1, updatedAt: -1, _id: -1 });


export const NotificationDelivery = mongoose.model("NotificationDelivery", notificationSchema);
