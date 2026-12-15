import { verifyToken } from '../utils/security/generateToken.js';
import { getRedis } from '../config/redis/redis.js';
import { redisCachingKey } from '../utils/cache/rediskeys.js';
import { User } from '../modules/identity/models/user.model.js';
import { AppError } from '../utils/errors/AppError.js';
import { returnError } from '../utils/errors/errorHandler.js';

export const verifyJwt = async (req, res, next) => {
    try {
        const accessToken = /^Bearer ([^\s]+)$/i.exec(req.headers.authorization)?.[1];
        const payload = verifyToken(accessToken, 'access');
        const key = redisCachingKey.Sessions(payload._id);
        const session = await getRedis().hget(key, payload.sid);
        const expiresAt = session && JSON.parse(session)?.expiresAt;

        if (!Number.isFinite(expiresAt) || expiresAt <= Date.now() / 1000) {
            throw new AppError('Invalid session', 401);
        }

        const user = await User.findActiveAccount(payload._id);
        if (!user) {
            await getRedis().del(key);
            throw new AppError('Invalid session', 401);
        }

        // A session issued before promotion must not inherit admin access.
        if (user.role === 'admin' && payload.role !== 'admin') {
            throw new AppError('Sign in again to use admin access', 401);
        }

        req.user = { ...payload, role: user.role };
        next();
    } catch (error) {
        returnError(res, error);
    }
};
