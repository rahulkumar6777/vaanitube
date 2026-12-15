import { envs } from "../../lib/env.js";

const frontendOptions = {
    origin: envs.FRONTEND_URI,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization']
};

const platformSettingsOptions = {
    ...frontendOptions,
    origin: envs.CSRF_ALLOWED_ORIGINS,
    allowedHeaders: [...frontendOptions.allowedHeaders, 'X-CSRF-Protection']
};

export const corsOption = (req, callback) => {
    const isPlatformSettingsRoute = /^\/api\/v1\/admin\/(?:platform|health|auth)(?:\/|$)/i.test(req.path);
    callback(null, isPlatformSettingsRoute ? platformSettingsOptions : frontendOptions);
};
