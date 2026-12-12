import { body } from "express-validator";

export const loginValidator = [
    body("email")
        .isString().bail()
        .trim()
        .notEmpty()
        .withMessage("Email is required")
        .isEmail()
        .withMessage("Invalid email address")
        .normalizeEmail()
        .isLength({ max: 254 })
        .withMessage("Email is too long"),
    body("password")
        .notEmpty()
        .withMessage("Password is required")
        .isString()
        .withMessage('password must be a String')
        .isLength({ max: 64 })
        .withMessage("Password is too long")
        .bail()
        .isByteLength({ max: 72 })
        .withMessage("Password is too long"),
]
