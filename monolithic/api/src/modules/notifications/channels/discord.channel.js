import {
    validateDiscordWebhookUrl
} from "../../../config/notifications/discord.config.js";

import { NOTIFICATION_SEVERITY_KEYS } from "../notification.constants.js";
import { getAlertsUrl, getAlertPresentation } from "../templates/platform-alert.template.js";

const requestTimeout = 5000;

function discordText(value) {
    return value.replace(/([\\`*_~|>\[\]<])/g, "\\$1");
}

function parseRetryAfter(value) {

    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return null;
    }

    const seconds = Number(value);

    if (!Number.isFinite(seconds) || seconds < 0) {
        return null;
    }

    return Math.max(1000, Math.ceil(seconds * 1000));
}


export function createDiscordChannel({
    webhookUrl,
    environment = "development",
    adminUrl,
    fetchImpl = globalThis.fetch
}) {

    const url = validateDiscordWebhookUrl(webhookUrl);

    // here i wait for Discord message confirmation
    url.searchParams.set("wait", "true");
    const alertsUrl = getAlertsUrl(adminUrl);
    if (alertsUrl) url.searchParams.set("with_components", "true");

    let blockedUntil = 0;


    async function send(payload, type = null, alertId = null) {

        // here i validate the notification payload
        if (
            !payload ||
            typeof payload.title !== "string" ||
            !payload.title.trim() ||
            payload.title.length > 200 ||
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


        // here i prevent requests during Discord rate limits
        if (Date.now() < blockedUntil) {
            return {
                success: false,
                attempted: false,
                retryable: true,
                retryAfterMs: blockedUntil - Date.now(),
                errorCode: "DISCORD_RATE_LIMITED"
            };
        }


        const { style, event, timeLabel, hint, id, title, message, stage } =
            getAlertPresentation(payload, type, environment, alertId);

        // here i prepare the Discord message
        const fields = [
            { name: "Environment", value: discordText(stage), inline: true },
            { name: timeLabel, value: `<t:${Math.floor(occurredAt.getTime() / 1000)}:R>`, inline: true }
        ];
        if (id) fields.push({ name: "Incident ID", value: "`" + id + "`" });

        const body = {
            username: "VaaniTube Monitor",
            allowed_mentions: { parse: [] },
            embeds: [{
                author: { name: style.icon + "  " + style.label + "   ·   " + event },
                title: discordText(title).slice(0, 256),
                description: discordText(message) + (hint ? "\n\n" + hint : ""),
                color: parseInt(style.accent.slice(1), 16),
                fields,
                footer: { text: "VaaniTube  ·  Platform monitoring" },
                timestamp: occurredAt.toISOString()
            }]
        };

        if (alertsUrl) {
            body.components = [{
                type: 1,
                components: [{ type: 2, style: 5, label: "Open alerts", url: alertsUrl }]
            }];
        }


        try {

            const response = await fetchImpl(url.toString(), {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(body),

                signal: AbortSignal.timeout(requestTimeout),

                redirect: "error"
            });


            // here i handle Discord rate limiting
            if (response.status === 429) {

                let retryAfterMs = parseRetryAfter(
                    response.headers.get("Retry-After")
                );

                if (retryAfterMs === null) {
                    const data = await response.json()
                        .catch(() => null);

                    retryAfterMs = parseRetryAfter(data?.retry_after);
                }

                retryAfterMs ??= 60000;

                blockedUntil = Date.now() + retryAfterMs;

                await response.body?.cancel().catch(() => {});

                return {
                    success: false,
                    attempted: true,
                    retryable: true,
                    retryAfterMs,
                    statusCode: 429,
                    errorCode: "DISCORD_RATE_LIMITED"
                };
            }


            // here i respect the remaining rate limit
            if (
                response.headers.get("X-RateLimit-Remaining") === "0"
            ) {

                const resetAfter = parseRetryAfter(
                    response.headers.get("X-RateLimit-Reset-After")
                );

                if (resetAfter !== null) {
                    blockedUntil = Math.max(
                        blockedUntil,
                        Date.now() + resetAfter
                    );
                }
            }


            await response.body?.cancel().catch(() => {});


            if (!response.ok) {

                return {
                    success: false,
                    attempted: true,
                    retryable:
                        response.status === 408 ||
                        response.status >= 500,

                    statusCode: response.status,

                    errorCode: `DISCORD_HTTP_${response.status}`
                };
            }


            return {
                success: true,
                attempted: true,
                retryable: false,
                statusCode: response.status
            };

        } catch (error) {

            const timeout =
                error.name === "TimeoutError" ||
                error.name === "AbortError";

            return {
                success: false,
                attempted: true,
                retryable: true,

                errorCode: timeout
                    ? "DISCORD_TIMEOUT"
                    : "DISCORD_NETWORK_ERROR"
            };
        }
    }


    return {
        send
    };
}
