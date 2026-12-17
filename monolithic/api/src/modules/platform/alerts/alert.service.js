import { PlatformAlert } from "./alert.model.js";
import { ALERT_TYPE_KEYS, ALERT_SOURCE_KEYS, ALERT_SEVERITY_KEYS, ALERT_ACTOR_KEYS, ALERT_STATUS_FLAGS } from "./alert.constants.js";

const queryTimeout = 2500;


function validateActorId(actorId) {
    if (
        typeof actorId !== "string" ||
        !actorId.trim() ||
        actorId.length > 128
    ) {
        throw new Error("Invalid actor identity");
    }
}


function validateAlertId(alertId) {
    if (
        typeof alertId !== "string" ||
        !/^[a-f0-9]{24}$/i.test(alertId)
    ) {
        throw new Error("Invalid alert ID");
    }
}


function getDedupeKey(type, source, target) {

    if (!ALERT_TYPE_KEYS.includes(type)) {
        throw new Error("Invalid alert type");
    }

    if (!ALERT_SOURCE_KEYS.includes(source)) {
        throw new Error("Invalid alert source");
    }

    if (
        typeof target !== "string" ||
        !/^[a-zA-Z0-9._-]{1,128}$/.test(target)
    ) {
        throw new Error("Invalid alert target");
    }

    return `${type}:${source}:${target}`;
}

export async function createOrUpdateAlert(input, session = null) {

    const { type, source, target, severity, message, observedAt = new Date(), firstSeenAt = observedAt, observationCount = 1 } = input;


    const dedupeKey = getDedupeKey(type, source, target);

    if (!ALERT_SEVERITY_KEYS.includes(severity)) {
        throw new Error("Invalid alert severity");
    }

    if (typeof message !== "string" || !message.trim() || message.length > 500) {
        throw new Error("Invalid alert message");
    }

    if (!(observedAt instanceof Date) || Number.isNaN(observedAt.getTime()) || !(firstSeenAt instanceof Date) || Number.isNaN(firstSeenAt.getTime()) || firstSeenAt > observedAt) {
        throw new Error("Invalid observation time");
    }

    if (!Number.isSafeInteger(observationCount) || observationCount < 1) {
        throw new Error("Invalid observation count");
    }


    // here i find or create an active alert
    const filter = {
        dedupeKey,
        resolvedAt: null
    };

    const update = {
        $setOnInsert: {
            type,
            source,
            target,
            dedupeKey,
            firstSeenAt,
            status: ALERT_STATUS_FLAGS.OPEN,
            resolvedAt: null
        },

        $set: {
            severity,
            message: message.trim()
        },

        $max: {
            lastSeenAt: observedAt
        },

        $inc: {
            observations: observationCount
        }
    };

    const options = {
        upsert: true,
        returnDocument: "after",
        includeResultMetadata: true,
        runValidators: true,
        setDefaultsOnInsert: true,
        session
    };


    let result;

    try {

        result = await PlatformAlert.findOneAndUpdate(filter, update, options).maxTimeMS(queryTimeout);

    } catch (error) {

        // here i handle concurrent insert conflicts
        if (
            error.code !== 11000 ||
            error.keyPattern?.dedupeKey !== 1 ||
            session
        ) {
            throw error;
        }

        result = await PlatformAlert.findOneAndUpdate(
            filter,
            update,
            {
                ...options,
                upsert: false
            }
        ).maxTimeMS(queryTimeout);

    }

    if (!result?.value) {
        throw new Error("Could not create or update alert");
    }

    return {
        created: result.lastErrorObject.updatedExisting === false,
        alert: result.value.toObject()
    };
}


export async function getActiveAlert(type, source, target, session = null) {

    const dedupeKey = getDedupeKey(type, source, target);
    return await PlatformAlert.findOne({ dedupeKey, resolvedAt: null }).session(session).maxTimeMS(queryTimeout).lean();
}

export async function acknowledgeAlert(alertId, actorId, session = null) {
    validateAlertId(alertId);
    validateActorId(actorId);

    return await PlatformAlert.findOneAndUpdate(
        { _id: alertId, status: ALERT_STATUS_FLAGS.OPEN, resolvedAt: null },
        {
            $set: {
                status: ALERT_STATUS_FLAGS.ACKNOWLEDGED,
                acknowledgedBy: actorId,
                acknowledgedAt: new Date()
            }
        },
        { returnDocument: "after", runValidators: true, session }
    ).maxTimeMS(queryTimeout).lean();
}

export async function resolveAlert(alertId, input, session = null) {

    const { actorId, actorType, reason } = input;

    validateAlertId(alertId);
    validateActorId(actorId);

    if (!ALERT_ACTOR_KEYS.includes(actorType)) {
        throw new Error("Invalid actor type");
    }

    if (typeof reason !== "string" || reason.trim().length < 5 || reason.length > 500) {
        throw new Error("Invalid resolution reason");
    }


    const alert = await PlatformAlert.findOneAndUpdate(
        {
            _id: alertId,
            resolvedAt: null,
            status: {
                $in: [
                    ALERT_STATUS_FLAGS.OPEN,
                    ALERT_STATUS_FLAGS.ACKNOWLEDGED
                ]
            }
        },
        {
            $set: {
                status: ALERT_STATUS_FLAGS.RESOLVED,
                resolvedBy: actorId,
                resolvedByType: actorType,
                resolvedAt: new Date(),
                resolutionReason: reason.trim()
            }
        },
        {
            returnDocument: "after",
            runValidators: true,
            session
        }
    ).maxTimeMS(queryTimeout).lean();

    return alert;
}
