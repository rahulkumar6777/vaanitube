import { validationResult } from "express-validator";
import { envs } from "../../../lib/env.js";
import { getRedis } from "../../../config/redis/redis.js";
import { redisCachingKey } from "../../../utils/cache/rediskeys.js";
import { returnError } from "../../../utils/errors/errorHandler.js";
import { generateToken, verifyToken } from "../../../utils/security/generateToken.js";
import { getClearRefreshTokenOptions, getRefreshTokenOptions } from "../../../utils/security/cookieOption.js";
import { loginService } from "../../identity/services/login.service.js";
import { refreshTokenService } from "../../identity/services/refreshToken.service.js";

const cookieName = "AdminRefreshToken";
const path = "/api/v1/admin/auth";

export function adminAuthGuard(req, res, next) {
    res.set("Cache-Control", "no-store");
    if (!envs.ADMIN_URI || req.get("Origin") !== envs.ADMIN_URI || Object.keys(req.bodyPolluted || {}).length) {
        return res.status(403).json({ message: "Invalid admin request" });
    }
    next();
}

function sendSession(res, tokens) {
    return res.cookie(cookieName, tokens.RefreshToken, { ...getRefreshTokenOptions(tokens.expiresAt), path })
        .json({ accessToken: tokens.AccessToken });
}

async function removeSession(token) {
    if (!token) return;
    try {
        const { _id, sid } = verifyToken(token, "refresh", "admin");
        await getRedis().hdel(redisCachingKey.Sessions(_id), sid);
    } catch (error) {
        if (error.status !== 401) throw error;
    }
}

export async function adminLogin(req, res) {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

        // Only an active administrator may sign in while public login is disabled.
        const user = await loginService(req);
        if (user.role !== "admin") return res.status(403).json({ message: "Administrator access required" });

        // Replace this console's session on re-authentication, keeping the dashboard session.
        await removeSession(req.cookies?.[cookieName]);
        return sendSession(res, await generateToken(user._id, user.role, "admin"));
    } catch (error) {
        return returnError(res, error);
    }
}

export async function adminRefresh(req, res) {
    try {
        return sendSession(res, await refreshTokenService(req.cookies?.[cookieName], "admin"));
    } catch (error) {
        return returnError(res, error);
    }
}

export async function adminLogout(req, res) {
    try {
        await removeSession(req.cookies?.[cookieName]);
        return res.clearCookie(cookieName, { ...getClearRefreshTokenOptions(), path }).sendStatus(204);
    } catch (error) {
        return returnError(res, error);
    }
}
