import mongoose from 'mongoose';

const legalDocumentSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ['terms', 'privacy'],
        required: true,
        immutable: true
    },
    version: {
        type: String,
        trim: true,
        required: true,
        maxlength: 64,
        immutable: true
    },
    title: {
        type: String,
        trim: true,
        required: true,
        maxlength: 200,
        immutable: true
    },
    content: {
        type: String,
        trim: true,
        required: true,
        immutable: true
    },
    previousVersion: {
        type: String,
        maxlength: 64,
        immutable: true
    },
    restoredFrom: {
        type: String,
        maxlength: 64,
        immutable: true
    },
    publishedAt: {
        type: Date,
        default: Date.now,
        required: true,
        immutable: true
    }
}, { strict: 'throw' });

legalDocumentSchema.index({ type: 1, version: 1 }, { unique: true });
legalDocumentSchema.index({ type: 1, publishedAt: -1, _id: -1 });
// Only one publication can replace a given version. Legacy documents have no previousVersion.
legalDocumentSchema.index({ type: 1, previousVersion: 1 }, {
    unique: true,
    partialFilterExpression: { previousVersion: { $type: 'string' } }
});

export const LegalDocument = mongoose.model('LegalDocument', legalDocumentSchema);
