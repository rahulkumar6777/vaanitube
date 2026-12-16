import mongoose, { Schema } from 'mongoose';
import { AUDIT_ACTION_KEYS, AUDIT_ACTOR_KEYS, AUDIT_RESOURCE_KEYS } from './audit.constants.js';


export const auditSchema = new mongoose.Schema({
    requestId: {
        type: String,
        required: function () {
            return this.actorType !== "system";
        },
        default: null,
        maxlength: 128,
        immutable: true
    },
    actorId: {
        type: String,
        required: function () {
            return this.actorType !== "system";
        },
        default: null,
        maxlength: 128,
        immutable: true
    },
    actorType: {
        type: String,
        enum: AUDIT_ACTOR_KEYS,
        required: true,
        immutable: true
    },
    action: {
        type: String,
        enum: AUDIT_ACTION_KEYS,
        required: true,
        immutable: true
    },
    resource: {
        type: String,
        enum: AUDIT_RESOURCE_KEYS,
        required: true,
        immutable: true
    },
    resourceId: {
        type: String,
        required: true,
        maxlength: 128,
        immutable: true
    },
    before: {
        type: Schema.Types.Mixed,
        required: true,
        immutable: true
    },
    after: {
        type: Schema.Types.Mixed,
        required: true,
        immutable: true
    },
    reason: {
        type: String,
        required: true,
        trim: true,
        minlength: 5,
        maxlength: 500,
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
    timestamps: {
        createdAt: true,
        updatedAt: false
    },
    collection: "audit_logs"
})

auditSchema.index({ createdAt: -1, _id: -1 });

auditSchema.index({ actorId: 1, createdAt: -1 });

auditSchema.index({ action: 1, createdAt: -1 });

auditSchema.index({ requestId: 1 });

auditSchema.index({ resource: 1, resourceId: 1, createdAt: -1 });


export const Audit = mongoose.model("Audit", auditSchema)