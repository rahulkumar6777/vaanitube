import { createHash } from "node:crypto";
import { NotificationDelivery } from "./notification.model.js";
import { NOTIFICATION_CHANNEL_FLAGS, NOTIFICATION_AUDIENCE_FLAGS, NOTIFICATION_TYPE_FLAGS } from "./notification.constants.js";
import { getPlatformNotificationChannels } from "./notification.policy.js";
import { createPlatformAlertPayload } from "./templates/platform-alert.template.js";


function getDedupeKey(notificationId, channel, audience, recipientId) {

    return createHash("sha256")
        .update(JSON.stringify([
            notificationId,
            channel,
            audience,
            recipientId
        ]))
        .digest("hex");
}


export async function enqueueNotification(
    input,
    session = null
) {

    const {
        notificationId,
        alertId = null,
        type,
        payload,
        recipients
    } = input;


    if (!Array.isArray(recipients)) {
        throw new Error("Invalid notification recipients");
    }

    if (
        typeof notificationId !== "string" ||
        !notificationId.trim() ||
        notificationId.length > 200
    ) {
        throw new Error("Invalid notification identity");
    }


    const operations = [];
    const uniqueDeliveries = new Set();

    const now = new Date();


    for (const recipient of recipients) {

        const {
            channel,
            audience,
            recipientId
        } = recipient;


        const dedupeKey = getDedupeKey(
            notificationId,
            channel,
            audience,
            recipientId
        );


        if (uniqueDeliveries.has(dedupeKey)) {
            continue;
        }

        uniqueDeliveries.add(dedupeKey);


        // here i prepare and validate a notification delivery
        const delivery = new NotificationDelivery({
            notificationId,
            alertId,
            type,
            channel,
            audience,
            recipientId,
            dedupeKey,
            payload
        });

        await delivery.validate();


        operations.push({
            updateOne: {
                filter: {
                    dedupeKey
                },

                update: {
                    $setOnInsert: {
                        ...delivery.toObject(),
                        createdAt: now,
                        updatedAt: now
                    }
                },

                upsert: true,

                timestamps: false
            }
        });
    }


    if (!operations.length) {
        return {
            queued: 0,
            alreadyQueued: 0
        };
    }


    const result = await NotificationDelivery.bulkWrite(
        operations,
        {
            ordered: true,
            session
        }
    );


    return {
        queued: result.upsertedCount,

        alreadyQueued:
            operations.length - result.upsertedCount
    };
}


export function createNotificationService({
    getAdminRecipientIds,
    resolveEmailRecipient,
    emailChannel,
    discordChannel,
    adminEmailEnabled = true,
    warningEmailEnabled = false
}) {


    async function queuePlatformAlert(
        alert,
        type,
        {
            session = null,
            reminderKey = null
        } = {}
    ) {

        const allowedTypes = [
            NOTIFICATION_TYPE_FLAGS.PLATFORM_ALERT_OPENED,
            NOTIFICATION_TYPE_FLAGS.PLATFORM_ALERT_RECOVERED,
            NOTIFICATION_TYPE_FLAGS.PLATFORM_ALERT_REMINDER
        ];

        if (!allowedTypes.includes(type)) {
            throw new Error("Invalid platform notification type");
        }


        let notificationId = `platform:${alert._id}:${type}`;


        // here i identify individual reminder notifications
        if (
            type === NOTIFICATION_TYPE_FLAGS.PLATFORM_ALERT_REMINDER
        ) {

            if (
                typeof reminderKey !== "string" ||
                !reminderKey.trim() ||
                reminderKey.length > 80
            ) {
                throw new Error("Invalid reminder identity");
            }

            notificationId += `:${reminderKey}`;
        }


        const channels = getPlatformNotificationChannels(
            alert,
            type,
            {
                adminEmailEnabled,
                warningEmailEnabled
            }
        );

        const recipients = [];


        // here i add the Discord destination
        if (
            channels.includes(NOTIFICATION_CHANNEL_FLAGS.DISCORD)
        ) {

            recipients.push({
                channel: NOTIFICATION_CHANNEL_FLAGS.DISCORD,
                audience: NOTIFICATION_AUDIENCE_FLAGS.ADMIN,
                recipientId: "platform-emergency"
            });
        }


        // here i fetch all eligible administrators
        if (
            channels.includes(NOTIFICATION_CHANNEL_FLAGS.EMAIL)
        ) {

            const adminIds = await getAdminRecipientIds(session);

            for (const adminId of adminIds) {

                recipients.push({
                    channel: NOTIFICATION_CHANNEL_FLAGS.EMAIL,
                    audience: NOTIFICATION_AUDIENCE_FLAGS.ADMIN,
                    recipientId: String(adminId)
                });
            }
        }


        const result = await enqueueNotification({
            notificationId,
            alertId: alert._id,
            type,
            payload: createPlatformAlertPayload(alert, type),
            recipients
        }, session);


        return {
            notificationId,
            ...result
        };
    }



    async function deliverNotification(delivery) {

        // here i handle Discord notification delivery
        if (
            delivery.channel === NOTIFICATION_CHANNEL_FLAGS.DISCORD
        ) {

            if (
                delivery.audience !== NOTIFICATION_AUDIENCE_FLAGS.ADMIN ||
                delivery.recipientId !== "platform-emergency"
            ) {

                return {
                    success: false,
                    attempted: false,
                    retryable: false,
                    errorCode: "INVALID_DISCORD_DESTINATION"
                };
            }

            return await discordChannel.send(
                delivery.payload,
                delivery.type,
                delivery.alertId
            );
        }



        // here i handle email notification delivery
        if (
            delivery.channel === NOTIFICATION_CHANNEL_FLAGS.EMAIL
        ) {

            const email = await resolveEmailRecipient({
                recipientId: delivery.recipientId,
                audience: delivery.audience
            });


            if (!email) {

                return {
                    success: false,
                    attempted: false,
                    retryable: false,
                    skipped: true,
                    errorCode: "RECIPIENT_NOT_ELIGIBLE"
                };
            }


            return await emailChannel.send(
                delivery.payload,
                email,
                delivery.type,
                delivery.alertId
            );
        }


        return {
            success: false,
            attempted: false,
            retryable: false,
            errorCode: "UNSUPPORTED_NOTIFICATION_CHANNEL"
        };
    }


    return {
        queuePlatformAlert,
        deliverNotification
    };
}
