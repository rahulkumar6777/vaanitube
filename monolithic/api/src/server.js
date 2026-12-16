import { connectToMongoDB, disconnectFromMongoDB } from "./config/dataBases/mongoDb.js";
import { connectRedis, disconnectRedis, getRedis } from "./config/redis/redis.js";
import app from "./index.js";
import { envs } from "./lib/env.js";
import { healthService } from "./modules/platform/health/health.service.js";
import { createHealthRouter } from "./modules/platform/health/health.routes.js";
import { initializePlatformSettings } from "./modules/platform/settings/platform-settings.service.js";
import { returnError } from "./utils/errors/errorHandler.js";
import { requestContext } from "./middleware/requestContext.middleware.js";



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
    try {

        // here i connect to the database before starting the server
        await Promise.all([connectToMongoDB(), connectRedis()]);

        // Phase 2
        await initializePlatformSettings();
        const stopMonitoring = healthService.startMonitoring(getRedis());

        const server = app.listen(envs.PORT, 'localhost', () => {
            console.log(
                `[SERVER] Running at http://localhost:${envs.PORT}`
            );
        });

        let shuttingDown = false;
        const shutdown = () => {

            if (shuttingDown) return;
            shuttingDown = true;
            stopMonitoring();

            console.log("[SERVER] Shutting down");

            server.close(async () => {
                try {
                    await disconnectRedis();
                    await disconnectFromMongoDB();
                    process.exit(0);
                } catch {
                    process.exit(1);
                }
            });

            setTimeout(() => process.exit(1), 10000).unref();
        };

        server.on("error", (err) => {
            console.error("[SERVER]", err.message);
            process.exit(1);
        });

        process.on("SIGTERM", shutdown);
        process.on("SIGINT", shutdown);

    } catch {
        console.error("[STARTUP ERROR] Could not initialize MongoDB, Redis, required indexes, or server");
        process.exit(1);
    }
};

startServer();
