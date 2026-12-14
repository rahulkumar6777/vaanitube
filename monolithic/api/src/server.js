import { connectToMongoDB, disconnectFromMongoDB } from "./config/dataBases/mongoDb.js";
import { connectRedis, disconnectRedis, getRedis } from "./config/redis/redis.js";
import app from "./index.js";
import { envs } from "./lib/env.js";
import { httpMetrics } from "./modules/platform/observability/http-metrics.middleware.js";
import { createHealthService } from "./modules/platform/health/health.service.js";
import { createHealthRouter } from "./modules/platform/health/health.routes.js";


const healthService = createHealthService({
    redisPing: () => getRedis().ping()
});


// ye middleware is used to record http metrics for observability
app.use(httpMetrics);


// this is the health check endpoint
app.use("/health", createHealthRouter(healthService));

// routers
import router from "./router/index.js";
app.use('/api', router)


const startServer = async () => {
    try {

        // here i connect to the database before starting the server
        await Promise.all([connectToMongoDB(), connectRedis()]);

        const server = app.listen(envs.PORT, 'localhost', () => {
            console.log(
                `[SERVER] Running at http://localhost:${envs.PORT}`
            );
        });


        // const platformMaintenance = setInterval(platformWorker, 60000);
        // platformMaintenance.unref();
        // void platformWorker();

        let shuttingDown = false;
        const shutdown = () => {

            if (shuttingDown) return;
            shuttingDown = true;
            // clearInterval(platformMaintenance);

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
