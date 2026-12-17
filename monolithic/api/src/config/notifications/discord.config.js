export function validateDiscordWebhookUrl(webhookUrl) {

    if (
        typeof webhookUrl !== "string" ||
        !webhookUrl.trim()
    ) {
        throw new Error("Discord webhook URL is required");
    }

    let url;

    try {
        url = new URL(webhookUrl.trim());
    } catch {
        throw new Error("Invalid Discord webhook URL");
    }


    // here i only allow valid Discord webhook endpoints
    if (
        url.protocol !== "https:" ||
        url.hostname !== "discord.com" ||
        url.port ||
        url.username ||
        url.password ||
        url.search ||
        url.hash ||
        !/^\/api\/(?:v\d+\/)?webhooks\/\d{1,20}\/[a-zA-Z0-9._-]{1,256}$/.test(url.pathname)
    ) {
        throw new Error("Invalid Discord webhook URL");
    }

    return url;
}