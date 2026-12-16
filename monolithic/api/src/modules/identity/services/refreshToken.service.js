import { hashToken, issueTokens, verifyToken } from '../../../utils/security/generateToken.js';
import { AppError } from '../../../utils/errors/AppError.js';
import { getRedis } from '../../../config/redis/redis.js';
import { redisCachingKey } from '../../../utils/cache/rediskeys.js';
import { User } from '../models/user.model.js';
import { createSecurityEvent, SECURITY_EVENT_FLAGS } from '../../platform/security-events/security-event.service.js';

// Concurrent requests never receive another request's replacement token.
const rotateSession = `
    local data = redis.call('HGET', KEYS[1], ARGV[1])
    if not data then return 401 end
    local session = cjson.decode(data)
    if session.scope ~= ARGV[6] then return 401 end
    local now = tonumber(ARGV[4])
    if session.expiresAt <= now or session.expiresAt ~= tonumber(ARGV[5]) then
        redis.call('HDEL', KEYS[1], ARGV[1])
        return 401
    end
    if session.hashedToken ~= ARGV[2] then
        if session.previousHash == ARGV[2] and now - session.rotatedAt < 5 then
            return 409
        end
        redis.call('HDEL', KEYS[1], ARGV[1])
        return 'reused'
    end
    session.previousHash = session.hashedToken
    session.hashedToken = ARGV[3]
    session.rotatedAt = now
    redis.call('HSET', KEYS[1], ARGV[1], cjson.encode(session))
    return 200
`;

export const refreshTokenService = async (refreshToken, expectedScope, context) => {
    const { _id, sid, exp, role, scope } = verifyToken(refreshToken, 'refresh', expectedScope, context);
    const denied = scope === 'admin' ? SECURITY_EVENT_FLAGS.ADMIN_ACCESS_DENIED : SECURITY_EVENT_FLAGS.UNAUTHORIZED_ACCESS;
    const user = await User.findActiveAccount(_id);
    const redis = getRedis();
    const key = redisCachingKey.Sessions(_id);

    if (!user) {
        await redis.del(key);
        void createSecurityEvent(denied, context, _id);
        throw new AppError('Invalid session', 401);
    }

    if (user.role !== role) {
        await redis.hdel(key, sid);
        void createSecurityEvent(denied, context, _id);
        throw new AppError('Account role changed. Sign in again.', 401);
    }

    const tokens = issueTokens(_id, user.role, sid, exp, scope);
    const status = await redis.eval(rotateSession, 1, key, sid,
        hashToken(refreshToken), hashToken(tokens.RefreshToken), Math.floor(Date.now() / 1000), exp, scope);

    if (status === 409) throw new AppError('Session already refreshed', 409);
    if (status !== 200) {
        const event = status === 'reused' ? SECURITY_EVENT_FLAGS.REFRESH_TOKEN_REUSED : denied;
        void createSecurityEvent(event, context, _id);
        throw new AppError('Invalid session', 401);
    }

    void createSecurityEvent(SECURITY_EVENT_FLAGS.TOKEN_REFRESHED, context, _id);
    return tokens;
};
