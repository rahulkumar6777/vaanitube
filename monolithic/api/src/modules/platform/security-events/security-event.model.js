import mongoose from "mongoose";
import { SECURITY_EVENT_KEYS, SECURITY_SEVERITY_KEYS } from "./security-event.constants.js";


export const securityEventSchema = new mongoose.Schema({

    requestId: {
        type: String,
        required: true,
        maxlength: 128,
        immutable: true
    },

    userId: {
        type: String,
        default: null,
        maxlength: 128,
        immutable: true
    },

    scope: {
        type: String,
        enum: ["user", "admin"],
        default: null,
        immutable: true
    },

    event: {
        type: String,
        enum: SECURITY_EVENT_KEYS,
        required: true,
        immutable: true
    },

    severity: {
        type: String,
        enum: SECURITY_SEVERITY_KEYS,
        required: true,
        immutable: true
    },

    ipAddress: {
        type: String,
        default: null,
        maxlength: 64,
        immutable: true
    },

    userAgent: {
        type: String,
        default: "",
        maxlength: 512,
        immutable: true
    }

}, {
    strict: "throw",
    bufferCommands: false,
    timestamps: {
        createdAt: true,
        updatedAt: false
    },
    collection: "security_events"
});


securityEventSchema.index({ createdAt: -1, _id: -1 });
securityEventSchema.index({ userId: 1, createdAt: -1 });
securityEventSchema.index({ event: 1, createdAt: -1 });
securityEventSchema.index({ ipAddress: 1, createdAt: -1 });
securityEventSchema.index({ requestId: 1 });


export const SecurityEvent = mongoose.model("SecurityEvent", securityEventSchema);