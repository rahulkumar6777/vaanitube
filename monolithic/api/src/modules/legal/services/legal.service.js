import { LegalDocument } from '../models/legalDocument.model.js';
import { AppError } from '../../../utils/errors/AppError.js';

// Publish a new version so past registrations keep a reference to the original text.
export const publishLegalDocument = ({ type, version, title, content }) => {
    return LegalDocument.create({ type, version, title, content });
};

export const getCurrentDocument = async (type, fields = 'version title content') => {
    const document = await LegalDocument.findOne({ type })
        .sort({ publishedAt: -1, _id: -1 })
        .select(fields)
        .lean();

    if (!document) throw new AppError('Legal document unavailable. Please try again later.', 503);
    return document;
};

export const getLegalVersions = async () => {
    const [terms, privacy] = await Promise.all([
        getCurrentDocument('terms', 'version'),
        getCurrentDocument('privacy', 'version')
    ]);

    return { termsVersion: terms.version, privacyNoticeVersion: privacy.version };
};

export const getRegistrationLegalRecord = async ({ termsVersion, privacyNoticeVersion }) => {
    const current = await getLegalVersions();
    if (termsVersion !== current.termsVersion || privacyNoticeVersion !== current.privacyNoticeVersion) {
        throw new AppError('Legal documents have changed. Reload signup and review both documents.', 409);
    }

    const acceptedAt = new Date();
    return {
        ...current,
        termsAcceptedAt: acceptedAt,
        privacyNoticeAcknowledgedAt: acceptedAt
    };
};
