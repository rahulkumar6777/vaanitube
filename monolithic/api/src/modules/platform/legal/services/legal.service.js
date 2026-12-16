import { LegalDocument } from '../models/legalDocument.model.js';
import { AppError } from '../../../../utils/errors/AppError.js';
import { createAuditLog } from '../../audit/audit.service.js';
import { AUDIT_ACTION_FLAGS, AUDIT_ACTOR_TYPES, AUDIT_RESOURCES_FLAGS } from '../../audit/audit.constants.js';

const newestFirst = { publishedAt: -1, _id: -1 };

export const getLegalDocumentById = async (type, id) => {
    const document = await LegalDocument.findOne({ type, _id: id }).maxTimeMS(2500).lean();
    if (!document) throw new AppError('Legal version not found.', 404);
    return document;
};

export const getLegalHistory = async (type, cursor) => {
    const current = await LegalDocument.findOne({ type }).sort(newestFirst).maxTimeMS(2500).lean();
    const limit = 10;
    const anchor = cursor ? await getLegalDocumentById(type, cursor) : current;
    const versions = anchor ? await LegalDocument.find({
        type,
        $or: [
            { publishedAt: { $lt: anchor.publishedAt } },
            { publishedAt: anchor.publishedAt, _id: { $lt: anchor._id } }
        ]
    }).select('-content').sort(newestFirst).limit(limit + 1).maxTimeMS(2500).lean() : [];

    const hasMore = versions.length > limit;
    if (hasMore) versions.pop();
    return {
        current,
        versions,
        pagination: { limit, hasMore, nextCursor: hasMore ? String(versions.at(-1)._id) : null }
    };
};

// Publish a new version so past registrations keep a reference to the original text.
export const publishLegalDocument = async (input, actorId, context) => {
    const { type, version, expectedVersion, reason, restoreId } = input;
    if (!actorId) throw new AppError('Administrator access required.', 401);
    await LegalDocument.init();

    return LegalDocument.db.transaction(async session => {
        const previous = await LegalDocument.findOne({ type }).sort(newestFirst)
            .select('-content').session(session).maxTimeMS(2500).lean();
        if ((previous?.version ?? null) !== expectedVersion) {
            throw new AppError('A newer version is available. Review it before publishing.', 409);
        }

        let source = input;
        if (restoreId) {
            source = await LegalDocument.findOne({ type, _id: restoreId }).session(session).maxTimeMS(2500).lean();
            if (!source) throw new AppError('Legal version not found.', 404);
            if (source.version === previous?.version) throw new AppError('This version is already live.', 400);
        }

        const [document] = await LegalDocument.create([{
            type,
            version,
            title: source.title,
            content: source.content,
            previousVersion: expectedVersion ?? '',
            restoredFrom: restoreId ? source.version : undefined,
            publishedAt: new Date(Math.max(Date.now(), previous ? previous.publishedAt.getTime() + 1 : 0))
        }], { session });

        await createAuditLog({
            requestId: context.requestId,
            actorId,
            actorType: AUDIT_ACTOR_TYPES.ADMIN,
            action: restoreId ? AUDIT_ACTION_FLAGS.LEGAL_RESTORED : AUDIT_ACTION_FLAGS.LEGAL_PUBLISHED,
            resource: AUDIT_RESOURCES_FLAGS.LEGAL_DOCUMENT,
            resourceId: type,
            before: previous,
            after: document,
            reason,
            ipAddress: context.ipAddress,
            userAgent: context.userAgent
        }, session);

        return document;
    }, {
        readPreference: 'primary',
        readConcern: { level: 'snapshot' },
        writeConcern: { w: 'majority' }
    });
};

export const getCurrentDocument = async (type, fields = 'version title content') => {
    const document = await LegalDocument.findOne({ type })
        .sort(newestFirst)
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
