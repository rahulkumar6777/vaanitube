import dotenv from "dotenv";
dotenv.config();


const requiredEnvs = [
    "PORT", "NODE_ENV",
    "MONGODB_URI", "REDIS_HOST", "REDIS_PORT", "REDIS_URL",
    "EMAIL_HOST", "EMAIL_PORT", "EMAIL_USER", "EMAIL_PASS",
    "IPINFO_TOKEN",
    "REFRESH_TOKEN_SECRET", 'REFRESH_TOKEN_EXPIRY', "ACCESS_TOKEN_SECRET", "ACCESS_TOKEN_EXPIRY",
    "FRONTEND_URI",
    "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET",
    "DOMAINDROP_SPACE_ID", "DOMAINDROP_API_KEY",
    "CSRF_ALLOWED_ORIGINS",
    "DISCORD_WEBHOOK_URL"
]

for (const env of requiredEnvs) {
    if (!process.env[env]) {
        throw new Error(`Missing required environment variable: ${env}`);
    }
}


if (process.env.ACCESS_TOKEN_SECRET === process.env.REFRESH_TOKEN_SECRET ||
    [process.env.ACCESS_TOKEN_SECRET, process.env.REFRESH_TOKEN_SECRET].some(secret => Buffer.byteLength(secret) < 32)) {
    throw new Error('Use separate token secrets of at least 32 bytes each');
}

const adminOrigin = process.env.ADMIN_URI || (process.env.NODE_ENV === "production" ? null : "http://localhost:5174");

function readBoolean(name, fallback) {
    const value = process.env[name];
    if (value === undefined) return fallback;
    if (value !== "true" && value !== "false") throw new Error("Invalid boolean for " + name);
    return value === "true";
}

function readInteger(name, fallback, minimum, maximum) {
    const raw = process.env[name];
    if (raw === undefined) return fallback;
    const value = Number(raw);
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(value) || value < minimum || value > maximum) {
        throw new Error("Invalid integer for " + name);
    }
    return value;
}

export const envs = {
    PORT: process.env.PORT,
    NODE_ENV: process.env.NODE_ENV,
    MONGODB_URI: process.env.MONGODB_URI,
    REDIS_HOST: process.env.REDIS_HOST,
    REDIS_PORT: process.env.REDIS_PORT,
    EMAIL_HOST: process.env.EMAIL_HOST,
    EMAIL_PORT: process.env.EMAIL_PORT,
    EMAIL_USER: process.env.EMAIL_USER,
    EMAIL_PASS: process.env.EMAIL_PASS,
    REDIS_URL: process.env.REDIS_URL,
    IPINFO_TOKEN: process.env.IPINFO_TOKEN,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    REFRESH_TOKEN_SECRET: process.env.REFRESH_TOKEN_SECRET,
    REFRESH_TOKEN_EXPIRY: process.env.REFRESH_TOKEN_EXPIRY,
    ACCESS_TOKEN_SECRET: process.env.ACCESS_TOKEN_SECRET,
    ACCESS_TOKEN_EXPIRY: process.env.ACCESS_TOKEN_EXPIRY,
    FRONTEND_URI: process.env.FRONTEND_URI,
    ADMIN_URI: adminOrigin,
    RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID,
    RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET,
    DOMAINDROP_SPACE_ID: process.env.DOMAINDROP_SPACE_ID,
    DOMAINDROP_API_KEY: process.env.DOMAINDROP_API_KEY,
    CSRF_ALLOWED_ORIGINS: [...process.env.CSRF_ALLOWED_ORIGINS.split(',').map(origin => origin.trim()), adminOrigin].filter(Boolean),
    DISCORD_WEBHOOK_URL: process.env.DISCORD_WEBHOOK_URL,
    PLATFORM_WORKER_ENABLED: readBoolean("PLATFORM_WORKER_ENABLED", true),
    PLATFORM_MONITOR_INTERVAL_MS: readInteger("PLATFORM_MONITOR_INTERVAL_MS", 30000, 1000, 2147483647),
    PLATFORM_NOTIFICATION_INTERVAL_MS: readInteger("PLATFORM_NOTIFICATION_INTERVAL_MS", 5000, 1000, 2147483647),
    PLATFORM_ALERT_REMINDER_MINUTES: readInteger("PLATFORM_ALERT_REMINDER_MINUTES", 60, 0, Math.floor(Number.MAX_SAFE_INTEGER / 60000)),
    PLATFORM_MEMORY_LIMIT_BYTES: readInteger("PLATFORM_MEMORY_LIMIT_BYTES", 0, 0, Number.MAX_SAFE_INTEGER),
    PLATFORM_ADMIN_EMAIL_ENABLED: readBoolean("PLATFORM_ADMIN_EMAIL_ENABLED", true),
    PLATFORM_WARNING_EMAIL_ENABLED: readBoolean("PLATFORM_WARNING_EMAIL_ENABLED", false)
}
