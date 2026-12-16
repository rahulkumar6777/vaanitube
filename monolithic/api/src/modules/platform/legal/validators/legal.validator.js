import { AppError } from '../../../../utils/errors/AppError.js';

export function validateLegalParams(type, id) {
    if (!['terms', 'privacy'].includes(type)) throw new AppError('Invalid legal document type.', 400);
    if (id !== undefined && (typeof id !== 'string' || !/^[a-f0-9]{24}$/i.test(id))) {
        throw new AppError('Invalid legal version ID.', 400);
    }
}

export function validateLegalUpdate(input, type, restoreId) {
    validateLegalParams(type, restoreId);
    const allowedKeys = ['version', 'expectedVersion', 'reason'];
    if (!restoreId) allowedKeys.push('title', 'content');

    if (!input || typeof input !== 'object' || Array.isArray(input) ||
        Object.keys(input).some(key => !allowedKeys.includes(key))) {
        throw new AppError('Invalid legal update.', 400);
    }

    const { version, expectedVersion, title, content, reason } = input;
    if (typeof version !== 'string' || !version.trim() || version.length > 64 || /[\x00-\x1f]/.test(version)) {
        throw new AppError('Enter a version of up to 64 characters.', 400);
    }
    if (expectedVersion !== null && (typeof expectedVersion !== 'string' || !expectedVersion.trim() || expectedVersion.length > 64)) {
        throw new AppError('Provide the current version, or null for first publication.', 400);
    }
    if (typeof reason !== 'string' || reason.trim().length < 5 || reason.length > 500) {
        throw new AppError('Enter a reason between 5 and 500 characters.', 400);
    }
    if (!restoreId && (typeof title !== 'string' || !title.trim() || title.length > 200 ||
        typeof content !== 'string' || !content.trim())) {
        throw new AppError('Enter a title of up to 200 characters and the full text.', 400);
    }

    return { type, version: version.trim(), expectedVersion, reason: reason.trim(), title, content, restoreId };
}
