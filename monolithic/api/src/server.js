import { connectToMongoDB, disconnectFromMongoDB } from "./config/dataBases/mongoDb.js";
import { connectRedis, disconnectRedis, getRedis } from "./config/redis/redis.js";
import app from "./index.js";
import { envs } from "./lib/env.js";
import { healthService } from "./modules/platform/health/health.service.js";
import { createHealthRouter } from "./modules/platform/health/health.routes.js";
import { initializePlatformSettings } from "./modules/platform/settings/platform-settings.service.js";
import { returnError } from "./utils/errors/errorHandler.js";
import { requestContext } from "./middleware/requestContext.middleware.js";
import { createDiscordChannel } from "./modules/notifications/channels/discord.channel.js";
import { createEmailChannel } from "./modules/notifications/channels/email.channel.js";
import { transporter } from "./utils/mail/transporter.js";
import { createHealthAdapters, getAdminRecipientIds, resolveEmailRecipient } from "./modules/platform/platform-adapters.js";
import { createPlatformRuntime, notifyStartupFailure } from "./modules/platform/platform-runtime.js";



app.use(requestContext)


// this is the health check endpoint
app.use("/health", createHealthRouter(healthService));



// routers
import router from "./router/index.js";
app.use('/api', router)
app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    return returnError(res, error);
});


const startServer = async () => {
    let discordChannel;
    const startupFailed = async () => {
        console.error("[STARTUP ERROR] Could not initialize MongoDB, Redis, required indexes, or server");
        const sent = await notifyStartupFailure(discordChannel).catch(() => false);
        if (!sent) console.error("[STARTUP ERROR] Emergency notification unavailable.");
        process.exit(1);
    };

    try {
        const channelOptions = { environment: envs.NODE_ENV, adminUrl: envs.ADMIN_URI };
        discordChannel = createDiscordChannel({ webhookUrl: envs.DISCORD_WEBHOOK_URL, ...channelOptions });
        const platformRuntime = createPlatformRuntime({
            discordChannel,
            emailChannel: createEmailChannel({ transporter, from: envs.EMAIL_USER, ...channelOptions }),
            getAdminRecipientIds,
            resolveEmailRecipient,
            healthAdapters: createHealthAdapters(envs.PLATFORM_MEMORY_LIMIT_BYTES),
            monitorIntervalMs: envs.PLATFORM_MONITOR_INTERVAL_MS,
            notificationIntervalMs: envs.PLATFORM_NOTIFICATION_INTERVAL_MS,
            reminderMs: envs.PLATFORM_ALERT_REMINDER_MINUTES * 60000,
            adminEmailEnabled: envs.PLATFORM_ADMIN_EMAIL_ENABLED,
            warningEmailEnabled: envs.PLATFORM_WARNING_EMAIL_ENABLED
        });
        app.locals.platformRuntime = platformRuntime;

        // here i connect to the database before starting the server
        await Promise.all([connectToMongoDB(), connectRedis()]);

        // Phase 2
        await initializePlatformSettings();
        await platformRuntime.initialize();
        const stopMonitoring = healthService.startMonitoring(getRedis());

        const server = app.listen(envs.PORT, 'localhost', () => {
            if (envs.PLATFORM_WORKER_ENABLED) platformRuntime.start();
            console.log(
                `[SERVER] Running at http://localhost:${envs.PORT}`
            );
        });

        let shuttingDown = false;
        const shutdown = () => {

            if (shuttingDown) return;
            shuttingDown = true;
            const drainWorkers = platformRuntime.stop();
            stopMonitoring();

            console.log("[SERVER] Shutting down");

            server.close(async () => {
                try {
                    await drainWorkers;
                    await disconnectRedis();
                    await disconnectFromMongoDB();
                    process.exit(0);
                } catch {
                    process.exit(1);
                }
            });

            setTimeout(() => process.exit(1), 10000).unref();
        };

        server.once("error", startupFailed);

        process.on("SIGTERM", shutdown);
        process.on("SIGINT", shutdown);

    } catch {
        await startupFailed();
    }
};

startServer();
