import { validationResult } from "express-validator";
import { returnDependencyError, returnError } from "../../../utils/errors/errorHandler.js";
import { loginService } from "../services/login.service.js";
import { generateToken } from "../../../utils/security/generateToken.js";
import { getRefreshTokenOptions } from "../../../utils/security/cookieOption.js";
import { createSecurityEvent, SECURITY_EVENT_FLAGS } from "../../platform/security-events/security-event.service.js";


export const loginController = async (req, res) => {
    try {

        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            void createSecurityEvent(SECURITY_EVENT_FLAGS.LOGIN_FAILED, req.context);
            return res.status(400).json({
                message: errors.array()[0].msg
            })
        };


        const user = await loginService(req);

        const { AccessToken, RefreshToken, expiresAt } = await generateToken(user._id, user.role, 'user');
        void createSecurityEvent(SECURITY_EVENT_FLAGS.LOGIN_SUCCESS, req.context, String(user._id));

        return res
            .cookie('RefreshToken', RefreshToken, getRefreshTokenOptions(expiresAt))
            .status(200)
            .json({
                success: true,
                message: 'Login Successful',
                AccessToken
            });

    } catch (error) {
        if (returnDependencyError(res, error)) return;
        if (error.status === 401 || error.status === 403) {
            void createSecurityEvent(SECURITY_EVENT_FLAGS.LOGIN_FAILED, req.context);
        }
        if (!error.status || error.status >= 500) console.error('Error in loginController:', error.name);
        returnError(res, error)
    }
}
