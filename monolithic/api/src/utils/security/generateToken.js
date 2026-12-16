import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { envs } from '../../lib/env.js';
import { getRedis } from '../../config/redis/redis.js';
import { redisCachingKey } from '../cache/rediskeys.js';
import { AppError } from '../errors/AppError.js';
import { createSecurityEvent, SECURITY_EVENT_FLAGS } from '../../modules/platform/security-events/security-event.service.js';

const MAX_SESSIONS_PER_USER = 2;
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

const getExpiry = (value, maximum) => {
    const match = /^(\d+)(s|m|h|d)$/.exec(value);
    const seconds = match && Number(match[1]) * { s: 1, m: 60, h: 3600, d: 86400 }[match[2]];
    if (!seconds) throw new Error('Use a positive token lifetime like 15m or 7d');
    return Math.min(seconds, maximum);
};

const accessLifetime = getExpiry(envs.ACCESS_TOKEN_EXPIRY, 15 * 60);
const refreshLifetime = getExpiry(envs.REFRESH_TOKEN_EXPIRY, SESSION_TTL_SECONDS);
const adminAccessLifetime = Math.min(accessLifetime, 5 * 60);
const adminSessionLifetime = Math.min(refreshLifetime, 8 * 60 * 60);
const accessKey = crypto.createSecretKey(Buffer.from(envs.ACCESS_TOKEN_SECRET));
const refreshKey = crypto.createSecretKey(Buffer.from(envs.REFRESH_TOKEN_SECRET));
const options = { issuer: 'vaanitube', audience: 'vaanitube-api' };

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const isValidScope = (scope, role) => scope === 'user' || (scope === 'admin' && role === 'admin');

export const verifyToken = (token, type, expectedScope = 'user', context) => {
    const secret = type === 'access' ? accessKey : refreshKey;
    let payload;
    try {
        payload = jwt.verify(token, secret, { ...options, algorithms: ['HS256'] });
        if (payload.type !== type || !Number.isInteger(payload.exp) || !Number.isInteger(payload.iat) ||
            payload.iat >= payload.exp || payload.iat > Math.floor(Date.now() / 1000) + 5 ||
            typeof payload.sid !== 'string' || !payload.sid || typeof payload.jti !== 'string' || !payload.jti ||
            !['viewer', 'creator', 'admin'].includes(payload.role) ||
            !isValidScope(payload.scope, payload.role) ||
            typeof payload._id !== 'string' || !/^[a-f0-9]{24}$/.test(payload._id)) {
            throw new Error();
        }
        if (payload.role === 'admin' && payload.exp - payload.iat >
            (type === 'access' ? adminAccessLifetime : adminSessionLifetime)) {
            throw new Error();
        }
    } catch (error) {
        if (context) {
            let event = SECURITY_EVENT_FLAGS.INVALID_TOKEN;
            if (token == null) event = SECURITY_EVENT_FLAGS.UNAUTHORIZED_ACCESS;
            if (error instanceof jwt.TokenExpiredError) event = SECURITY_EVENT_FLAGS.TOKEN_EXPIRED;
            void createSecurityEvent(event, context);
        }
        throw new AppError('Invalid or expired token', 401);
    }
    if (payload.scope !== expectedScope) {
        if (context) {
            const event = expectedScope === 'admin' ? SECURITY_EVENT_FLAGS.ADMIN_ACCESS_DENIED : SECURITY_EVENT_FLAGS.UNAUTHORIZED_ACCESS;
            void createSecurityEvent(event, context, payload._id);
        }
        throw new AppError('Token is not valid for this application', 403);
    }
    return payload;
};

export const issueTokens = (userId, role, sid, expiresAt, scope) => {
    if (!isValidScope(scope, role)) {
        throw new AppError('Invalid session scope', 403);
    }
    const now = Math.floor(Date.now() / 1000);
    const lifetime = role === 'admin' ? adminAccessLifetime : accessLifetime;
    const payload = { _id: String(userId), role, scope, sid, iat: now };
    return {
        AccessToken: jwt.sign({
            ...payload, type: 'access', exp: Math.min(now + lifetime, expiresAt)
        }, accessKey, { ...options, jwtid: crypto.randomUUID() }),
        RefreshToken: jwt.sign({
            ...payload, type: 'refresh', exp: expiresAt
        }, refreshKey, { ...options, jwtid: crypto.randomUUID() }),
        expiresAt
    };
};

// A single Redis hash keeps the device limit atomic across API instances.
const createSession = `
    local sessions = redis.call('HGETALL', KEYS[1])
    local oldest, createdAt
    for i = 1, #sessions, 2 do
        local session = cjson.decode(sessions[i + 1])
        if not oldest or session.createdAt < createdAt then
            oldest, createdAt = sessions[i], session.createdAt
        end
    end
    if #sessions >= tonumber(ARGV[3]) * 2 then
        redis.call('HDEL', KEYS[1], oldest)
    end
    redis.call('HSET', KEYS[1], ARGV[1], ARGV[2])
    redis.call('EXPIRE', KEYS[1], ARGV[4])
`;

export const generateToken = async (userId, role, scope) => {
    const sid = crypto.randomUUID();
    const lifetime = role === 'admin' ? adminSessionLifetime : refreshLifetime;
    const expiresAt = Math.floor(Date.now() / 1000) + lifetime;
    const tokens = issueTokens(userId, role, sid, expiresAt, scope);
    const session = {
        scope,
        hashedToken: hashToken(tokens.RefreshToken),
        createdAt: Date.now(),
        expiresAt
    };

    await getRedis().eval(createSession, 1, redisCachingKey.Sessions(userId),
        sid, JSON.stringify(session), MAX_SESSIONS_PER_USER, lifetime);

    return tokens;
};
