import { returnError } from "../../../utils/errors/errorHandler.js";
import { getClearRefreshTokenOptions, getRefreshTokenOptions } from "../../../utils/security/cookieOption.js";
import { refreshTokenService } from "../services/refreshToken.service.js";
import { getRedis } from "../../../config/redis/redis.js";
import { redisCachingKey } from "../../../utils/cache/rediskeys.js";
import { verifyToken } from "../../../utils/security/generateToken.js";
import { createSecurityEvent, SECURITY_EVENT_FLAGS } from "../../platform/security-events/security-event.service.js";

export const refreshTokenController = async (req, res) => {
    try {
        const result = await refreshTokenService(req.cookies?.RefreshToken, 'user', req.context);

        return res
            .cookie('RefreshToken', result.RefreshToken, getRefreshTokenOptions(result.expiresAt))
            .json({ accessToken: result.AccessToken });

    } catch (error) {
        returnError(res, error)
    }
}

export const logoutController = async (req, res) => {
    try {
        const token = req.cookies?.RefreshToken;
        const { _id, sid } = verifyToken(token, 'refresh', 'user', token ? req.context : undefined);
        const removed = await getRedis().hdel(redisCachingKey.Sessions(_id), sid);
        if (removed) void createSecurityEvent(SECURITY_EVENT_FLAGS.LOGOUT, req.context, _id);
        return res.clearCookie('RefreshToken', getClearRefreshTokenOptions()).sendStatus(204);
    } catch (error) {
        if (error.status === 401) {
            return res.clearCookie('RefreshToken', getClearRefreshTokenOptions()).sendStatus(204);
        }
        returnError(res, error)
    }
}

export const logoutAllController = async (req, res) => {
    try {
        const removed = await getRedis().del(redisCachingKey.Sessions(req.user._id));
        if (removed) void createSecurityEvent(SECURITY_EVENT_FLAGS.LOGOUT_ALL, req.context, req.user._id);
        return res.clearCookie('RefreshToken', getClearRefreshTokenOptions()).sendStatus(204);
    } catch (error) {
        returnError(res, error)
    }
}
