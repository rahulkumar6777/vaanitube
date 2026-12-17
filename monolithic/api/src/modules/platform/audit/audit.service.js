import { AUDIT_ACTION_FLAGS, AUDIT_ACTOR_KEYS, AUDIT_ACTOR_TYPES, AUDIT_RESOURCES_FLAGS } from "./audit.constants.js";
import { Audit } from "./audit.model.js";

const legalActions = [AUDIT_ACTION_FLAGS.LEGAL_PUBLISHED, AUDIT_ACTION_FLAGS.LEGAL_RESTORED];
const alertActions = [AUDIT_ACTION_FLAGS.ALERT_ACKNOWLEDGED, AUDIT_ACTION_FLAGS.ALERT_RESOLVED];

// here i prepare the snapshot based on the audit action
function createAuditSnapshot(action, data) {

    if (alertActions.includes(action)) {
        if (!["open", "acknowledged", "resolved"].includes(data?.status)) {
            throw new Error("Invalid alert snapshot");
        }
        for (const date of [data.acknowledgedAt, data.resolvedAt]) {
            if (date !== null && (!(date instanceof Date) || Number.isNaN(date.getTime()))) {
                throw new Error("Invalid alert snapshot date");
            }
        }
        const { status, acknowledgedBy, acknowledgedAt, resolvedBy, resolvedByType, resolvedAt, resolutionReason } = data;
        return { status, acknowledgedBy, acknowledgedAt, resolvedBy, resolvedByType, resolvedAt, resolutionReason };
    }

    if (action === AUDIT_ACTION_FLAGS.NOTIFICATION_TEST_REQUESTED) {
        if (data?.queued === false) return { queued: false };
        if (data?.queued !== true || !["discord", "email"].includes(data.channel) ||
            !/^test:[a-f0-9]{64}$/.test(data.notificationId)) {
            throw new Error("Invalid notification snapshot");
        }
        return { queued: true, channel: data.channel, notificationId: data.notificationId };
    }

    if (legalActions.includes(action)) {
        // Full text stays in the immutable legal version.
        if (data === null) return { version: null };
        if (!data?._id || typeof data.version !== "string" || !data.version.trim() ||
            typeof data.title !== "string" || !(data.publishedAt instanceof Date)) {
            throw new Error("Invalid legal snapshot");
        }
        return {
            documentId: String(data._id),
            version: data.version,
            title: data.title,
            publishedAt: data.publishedAt,
            restoredFrom: data.restoredFrom ?? null
        };
    }

    if (!data || typeof data.enabled !== "boolean" || !Number.isSafeInteger(data.version) || data.version < 0) {
        throw new Error("Invalid audit snapshot");
    }

    if (action === AUDIT_ACTION_FLAGS.FEATURE_UPDATED) {
        return {
            enabled: data.enabled,
            version: data.version
        };
    }

    if (action === AUDIT_ACTION_FLAGS.MAINTENANCE_UPDATED) {

        if (!["full", "read-only"].includes(data.mode)) {
            throw new Error("Invalid maintenance snapshot");
        }

        if (
            typeof data.message !== "string" ||
            data.message.length > 300
        ) {
            throw new Error("Invalid maintenance message");
        }

        for (const date of [data.startAt, data.endAt]) {
            if (date !== null && (!(date instanceof Date) || Number.isNaN(date.getTime()))) {
                throw new Error("Invalid maintenance snapshot date");
            }
        }

        return {
            enabled: data.enabled,
            mode: data.mode,
            startAt: data.startAt,
            endAt: data.endAt,
            message: data.message,
            version: data.version
        };
    }

    throw new Error("Invalid audit action");
}


export async function createAuditLog(input, session = null) {

    if (!input || typeof input !== "object" || Array.isArray(input)) {
        throw new Error("Invalid audit configuration");
    }

    const { requestId, actorId, actorType, action, resource, resourceId, before, after, reason, ipAddress, userAgent } = input;

    // here i validate the actor identity
    if (!AUDIT_ACTOR_KEYS.includes(actorType)) {
        throw new Error("Invalid audit actor type");
    }

    if (actorType !== AUDIT_ACTOR_TYPES.SYSTEM) {
        if (typeof actorId !== "string" || !actorId.trim()) {
            throw new Error("Invalid audit actor identity");
        }

        if (typeof requestId !== "string" || !requestId.trim()) {
            throw new Error("Invalid request identity");
        }
    }

    // here i check the action belongs to the correct resource
    if ((action === AUDIT_ACTION_FLAGS.FEATURE_UPDATED && resource !== AUDIT_RESOURCES_FLAGS.FEATURE_FLAG) ||
        (action === AUDIT_ACTION_FLAGS.MAINTENANCE_UPDATED && resource !== AUDIT_RESOURCES_FLAGS.MAINTENANCE) ||
        (legalActions.includes(action) && resource !== AUDIT_RESOURCES_FLAGS.LEGAL_DOCUMENT) ||
        (alertActions.includes(action) && resource !== AUDIT_RESOURCES_FLAGS.PLATFORM_ALERT) ||
        (action === AUDIT_ACTION_FLAGS.NOTIFICATION_TEST_REQUESTED &&
            (resource !== AUDIT_RESOURCES_FLAGS.NOTIFICATION || after?.notificationId !== resourceId))) {
        throw new Error("Invalid audit resource");
    }

    if (legalActions.includes(action) && (!after || after.type !== resourceId ||
        (before && before.type !== resourceId) || (action === AUDIT_ACTION_FLAGS.LEGAL_RESTORED && !after.restoredFrom))) {
        throw new Error("Invalid legal audit resource");
    }

    if (typeof resourceId !== "string" || !resourceId.trim()) {
        throw new Error("Invalid resource identity");
    }

    if (typeof reason !== "string" || reason.trim().length < 5 || reason.length > 500) {
        throw new Error("Invalid audit reason");
    }


    // here i prepare the audit data
    const auditData = {
        requestId: requestId ?? null,
        actorId: actorId ?? null,
        actorType,
        action,
        resource,
        resourceId,
        before: createAuditSnapshot(action, before),
        after: createAuditSnapshot(action, after),
        reason: reason.trim(),
        ipAddress: ipAddress ?? null,
        userAgent: userAgent ?? ""
    };

    // here i create the audit log within the transaction if provided
    if (session) {
        const [auditLog] = await Audit.create([auditData], { session });

        return auditLog;
    }


    return await Audit.create(auditData);
}


export async function getAuditLogs(query) {

    const { actorId, action, resource, resourceId, requestId, startAt, endAt, limit, cursor } = query;

    const filter = {};

    // here i prepare the filters
    if (actorId) filter.actorId = actorId;
    if (action) filter.action = action;
    if (resource) filter.resource = resource;
    if (resourceId) filter.resourceId = resourceId;
    if (requestId) filter.requestId = requestId;


    // here i prepare the date range
    if (startAt || endAt) {
        filter.createdAt = {};

        if (startAt) {
            filter.createdAt.$gte = startAt;
        }

        if (endAt) {
            filter.createdAt.$lt = endAt;
        }
    }


    // here i apply cursor pagination
    if (cursor) {
        filter.$or = [
            {
                createdAt: {
                    $lt: cursor.createdAt
                }
            },
            {
                createdAt: cursor.createdAt,
                _id: {
                    $lt: cursor.id
                }
            }
        ];
    }


    const logs = await Audit.find(filter).sort({ createdAt: -1, _id: -1 }).limit(limit + 1).maxTimeMS(2500).lean();


    // here i check if more audit logs are available
    const hasMore = logs.length > limit;

    if (hasMore) {
        logs.pop();
    }

    const lastLog = logs[logs.length - 1];

    const nextCursor = hasMore && lastLog ? `${lastLog.createdAt.toISOString()}|${lastLog._id.toString()}` : null;


    return {
        logs,
        pagination: {
            limit,
            hasMore,
            nextCursor
        }
    };
}

export async function getAuditLogById(id) {

    return await Audit.findById(id)
        .maxTimeMS(2500)
        .lean();
}
