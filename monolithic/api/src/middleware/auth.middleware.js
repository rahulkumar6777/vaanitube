import { envs } from '../lib/env.js';
import { getRedis } from '../config/redis/redis.js';
import { redisCachingKey } from '../utils/cache/rediskeys.js';
import { hashToken } from '../utils/security/generateToken.js';
import { validationResult } from 'express-validator';
import { returnDependencyError } from '../utils/errors/errorHandler.js';
import { createSecurityEvent, SECURITY_EVENT_FLAGS } from '../modules/platform/security-events/security-event.service.js';

const frontend = new URL(envs.FRONTEND_URI).origin;

export const authGuard = (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (Object.keys(req.bodyPolluted || {}).length) {
        return res.status(400).json({ message: 'Duplicate fields are not allowed' });
    }

    const origin = req.get('origin');
    const site = req.get('sec-fetch-site');

    if ((origin && origin !== frontend) ||
        (!origin && site && site !== 'same-origin' && site !== 'none') ||
        req.get('sec-fetch-mode') === 'navigate') {
        void createSecurityEvent(SECURITY_EVENT_FLAGS.CSRF_VIOLATION, req.context);
        return res.status(403).json({ message: 'Invalid request origin' });
    }
    next();
};

const increment = `
    local count = redis.call('INCR', KEYS[1])
    if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
    return count
`;

export const authLimit = (action, limit, seconds, byEmail = false) => async (req, res, next) => {
    if (byEmail && !validationResult(req).isEmpty()) return next();

    try {
        const value = byEmail ? req.body.email : req.ip;
        const key = redisCachingKey.AuthLimit(action, hashToken(value));
        const count = await getRedis().eval(increment, 1, key, seconds);
        if (count > limit) {
            // Record the first rejection for this key in each rate-limit window.
            if (count === limit + 1) {
                void createSecurityEvent(SECURITY_EVENT_FLAGS.RATE_LIMIT_EXCEEDED, req.context);
            }
            res.set('Retry-After', String(Math.max(1, await getRedis().ttl(key))));
            return res.status(429).json({ message: 'Too many requests. Please try again later' });
        }
        next();
    } catch (error) {
        if (returnDependencyError(res, error)) return;
        return res.status(503).json({ message: 'Authentication temporarily unavailable' });
    }
};
