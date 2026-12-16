import { verifyToken } from '../utils/security/generateToken.js';
import { getRedis } from '../config/redis/redis.js';
import { redisCachingKey } from '../utils/cache/rediskeys.js';
import { User } from '../modules/identity/models/user.model.js';
import { AppError } from '../utils/errors/AppError.js';
import { returnError } from '../utils/errors/errorHandler.js';
import { createSecurityEvent, SECURITY_EVENT_FLAGS } from '../modules/platform/security-events/security-event.service.js';

export const verifyJwt = async (req, res, next, scope = 'user') => {
    let payload;
    try {
        const header = req.headers.authorization;
        const accessToken = header == null ? undefined : /^Bearer ([^\s]+)$/i.exec(header)?.[1] || '';
        payload = verifyToken(accessToken, 'access', scope, req.context);
        const key = redisCachingKey.Sessions(payload._id);
        const redis = getRedis();
        const session = JSON.parse(await redis.hget(key, payload.sid));

        if (session?.scope !== payload.scope ||
            !Number.isSafeInteger(session.expiresAt) || session.expiresAt <= Date.now() / 1000 ||
            !Number.isSafeInteger(session.createdAt) || session.createdAt > Date.now() + 5000) {
            throw new AppError('Invalid session', 401);
        }

        const user = await User.findActiveAccount(payload._id);
        if (!user) {
            await redis.del(key);
            throw new AppError('Invalid session', 401);
        }

        // A session issued before a role change must not inherit new permissions.
        if (user.role !== payload.role) {
            await redis.hdel(key, payload.sid);
            throw new AppError('Account role changed. Sign in again.', payload.role === 'admin' ? 403 : 401);
        }

        req.user = { ...payload, role: user.role, sessionCreatedAt: session.createdAt };
        next();
    } catch (error) {
        if (payload && (error.status === 401 || error.status === 403)) {
            const event = scope === 'admin' ? SECURITY_EVENT_FLAGS.ADMIN_ACCESS_DENIED : SECURITY_EVENT_FLAGS.UNAUTHORIZED_ACCESS;
            void createSecurityEvent(event, req.context, payload._id);
        }
        returnError(res, error);
    }
};
