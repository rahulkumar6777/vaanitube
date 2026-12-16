import { validationResult } from "express-validator";
import { returnDependencyError, returnError } from "../../../utils/errors/errorHandler.js";
import { initRegisterCreatorService, initRegisterViewer, verifyRegisterService } from "../services/Register.service.js";
import { createSecurityEvent, SECURITY_EVENT_FLAGS } from "../../platform/security-events/security-event.service.js";
import fs from "fs/promises";


export const initRegisterViewerController = async (req, res) => {
    try {

        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: errors.array()[0].msg
            })
        }

        await initRegisterViewer(req);


        return res.status(200).json({
            success: true,
            message: "If this email is eligible, check your inbox for the registration OTP."
        });

    } catch (error) {
        returnError(res, error)
    }
}

export const verifyRegisterController = async (req, res) => {
    try {

        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: errors.array()[0].msg
            })
        }

        const userRole = await verifyRegisterService(req);

        return res.status(200).json({
            success: true,
            message: userRole === 'creator'
                ? "Email verified. Your creator account is pending review."
                : "Registration verified successfully"
        });

    } catch (error) {
        if (error.status === 400) {
            void createSecurityEvent(SECURITY_EVENT_FLAGS.OTP_VERIFICATION_FAILED, req.context);
        }
        returnError(res, error)
    }
}

export const initRegisterCreatorController = async (req, res) => {
    try {

        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: errors.array()[0].msg
            })
        }

        await initRegisterCreatorService(req);

        return res.status(200).json({
            success: true,
            message: "If this email is eligible, check your inbox for the registration OTP."
        });

    } catch (error) {
        if (returnDependencyError(res, error)) return;
        console.error('Error in initRegisterCreatorController:', error.name);
        returnError(res, error)
    } finally {
        await Promise.allSettled((req.files || []).map(file => fs.unlink(file.path)));
    }
}
