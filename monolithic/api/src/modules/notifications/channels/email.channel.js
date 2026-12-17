import {
    NOTIFICATION_SEVERITY_KEYS
} from "../notification.constants.js";
import { getAlertsUrl, getAlertPresentation } from "../templates/platform-alert.template.js";
import { renderAlertEmail } from "../templates/alert-email.template.js";


export function createEmailChannel({
    transporter,
    from,
    adminUrl,
    environment = "development"
}) {

    if (!transporter || typeof transporter.sendMail !== "function") {
        throw new Error("Invalid email transporter");
    }

    if (
        typeof from !== "string" ||
        !from.trim() ||
        /[\r\n]/.test(from)
    ) {
        throw new Error("Invalid email sender");
    }


    const alertsUrl = getAlertsUrl(adminUrl);

    async function send(payload, recipientEmail, type = null, alertId = null) {

        // here i validate the individual recipient
        if (
            typeof recipientEmail !== "string" ||
            recipientEmail.length > 254 ||
            !/^[^\s@,<>"\\;]+@[^\s@,<>"\\;]+\.[^\s@,<>"\\;]+$/.test(recipientEmail)
        ) {

            return {
                success: false,
                attempted: false,
                retryable: false,
                errorCode: "INVALID_EMAIL_RECIPIENT"
            };
        }


        // here i validate the notification payload
        if (
            !payload ||
            typeof payload.title !== "string" ||
            !payload.title.trim() ||
            payload.title.length > 200 ||
            /[\r\n]/.test(payload.title) ||
            typeof payload.message !== "string" ||
            !payload.message.trim() ||
            payload.message.length > 2000 ||
            !NOTIFICATION_SEVERITY_KEYS.includes(payload.severity)
        ) {

            return {
                success: false,
                attempted: false,
                retryable: false,
                errorCode: "INVALID_NOTIFICATION_PAYLOAD"
            };
        }


        const occurredAt = new Date(payload.occurredAt);

        if (
            !payload.occurredAt ||
            Number.isNaN(occurredAt.getTime())
        ) {

            return {
                success: false,
                attempted: false,
                retryable: false,
                errorCode: "INVALID_NOTIFICATION_TIME"
            };
        }


        const view = getAlertPresentation(payload, type, environment, alertId);
        const { subject, text, html } = renderAlertEmail(view, occurredAt, alertsUrl);


        try {

            const result = await transporter.sendMail({

                from,

                to: {
                    address: recipientEmail
                },

                subject,

                text,
                html,

                disableFileAccess: true,
                disableUrlAccess: true

            });


            if (!result.accepted?.length) {

                return {
                    success: false,
                    attempted: true,
                    retryable: false,
                    errorCode: "EMAIL_RECIPIENT_NOT_ACCEPTED"
                };
            }


            return {
                success: true,
                attempted: true,
                retryable: false
            };

        } catch (error) {

            const responseCode = error.responseCode;


            // here i handle temporary SMTP failures
            if (
                Number.isInteger(responseCode) &&
                responseCode >= 400 &&
                responseCode < 500
            ) {

                return {
                    success: false,
                    attempted: true,
                    retryable: true,
                    errorCode: `SMTP_${responseCode}`
                };
            }


            // here i handle permanent SMTP failures
            if (
                Number.isInteger(responseCode) &&
                responseCode >= 500 &&
                responseCode < 600
            ) {

                return {
                    success: false,
                    attempted: true,
                    retryable: false,
                    errorCode: `SMTP_${responseCode}`
                };
            }


            if (error.code === "EAUTH") {

                return {
                    success: false,
                    attempted: true,
                    retryable: false,
                    errorCode: "SMTP_AUTHENTICATION_FAILED"
                };
            }


            const networkErrors = [
                "ETIMEDOUT",
                "ECONNECTION",
                "ECONNRESET",
                "ESOCKET",
                "EDNS",
                "ETLS"
            ];

            const retryable = networkErrors.includes(error.code);


            return {
                success: false,
                attempted: true,
                retryable,

                errorCode: retryable
                    ? "SMTP_CONNECTION_ERROR"
                    : "SMTP_DELIVERY_FAILED"
            };

        }
    }


    return {
        send
    };
}
