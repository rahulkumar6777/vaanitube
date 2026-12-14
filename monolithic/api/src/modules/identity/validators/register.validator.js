import { body } from 'express-validator';

const accepted = value => value === true || value === 'true';

const legalValidation = [
    body('termsAccepted').custom(accepted).withMessage('Accept the Terms of Service to register.'),
    body('privacyNoticeAcknowledged').custom(accepted).withMessage('Acknowledge the Privacy Notice to register.'),
    body('termsVersion').isString().bail().isLength({ min: 1, max: 64 })
        .withMessage('Reload signup and review the current Terms of Service.'),
    body('privacyNoticeVersion').isString().bail().isLength({ min: 1, max: 64 })
        .withMessage('Reload signup and review the current Privacy Notice.')
];

export const initRegisterValidator = [
    ...legalValidation,
    body('fullName').isString().bail()
        .trim()
        .notEmpty()
        .withMessage('fullname is required')
        .isLength({ min: 3, max: 30 })
        .withMessage("fullname length between 3 to 30"),
    body('email').isString().bail()
        .trim()
        .notEmpty()
        .withMessage('email is required')
        .isEmail()
        .withMessage('Invalid email format')
        .normalizeEmail().isLength({ max: 254 }),
    body('phoneno').isString().bail()
        .trim()
        .notEmpty()
        .withMessage('phoneNO is required')
        .isMobilePhone('any', { strictMode: true })
        .withMessage('Invalid phone no , enter phone no with country code'),
    body("age").custom(value => ['string', 'number'].includes(typeof value)).bail()
        .notEmpty()
        .withMessage("age is required")
        .isInt({ min: 10, max: 120 })
        .withMessage('Age must be between 10 to 120')
        .toInt(),
    body('password').isString().bail()
        .notEmpty()
        .withMessage('password is required')
        .isLength({ min: 8, max: 30 })
        .withMessage("password length between 8 to 30")
        .matches(
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/
        )
        .withMessage(
            "Password must be characters and include uppercase, lowercase, number, and special character"
        )
]

export const verifyRegisterViewerValidator = [
    body("otp")
        .custom(value => ['string', 'number'].includes(typeof value) && /^\d{6}$/.test(String(value)))
        .withMessage("otp must be six digits")
        .bail().customSanitizer(value => String(value)),
    body('email').isString().bail()
        .trim()
        .notEmpty()
        .withMessage('email is required')
        .isEmail()
        .withMessage('Invalid email format')
        .normalizeEmail().isLength({ max: 254 }),
]


export const initRegisterCreatorValidation = [
    ...legalValidation,
    body("fullName").isString().bail()
        .trim()
        .notEmpty()
        .withMessage("fullName is Reqired")
        .isLength({ min: 3, max: 30 })
        .withMessage("fullname length between 3 to 30"),

    body("email").isString().bail()
        .trim()
        .notEmpty()
        .withMessage("Email is required")
        .isEmail()
        .withMessage("Invalid email address")
        .normalizeEmail()
        .isLength({ max: 254 })
        .withMessage("Email is too long"),
    body("phoneno").isString().bail()
        .trim()
        .notEmpty()
        .withMessage("Phone number is required")
        .isMobilePhone("any")
        .withMessage("Invalid phone number")
        .isLength({ min: 8, max: 20 })
        .withMessage("Phone number must be between 8 and 20 characters"),
    body("password").isString().bail()
        .notEmpty()
        .withMessage("Password is required")
        .isLength({ min: 8, max: 64 })
        .withMessage("Password must be between 8 and 64 characters")
        .isByteLength({ max: 72 })
        .withMessage("Password is too long")
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_+\-=[\]{};':"\\|,.<>/?]).+$/)
        .withMessage(
            "Password must contain uppercase, lowercase, number and special character"
        ),
    body("age").custom(value => ['string', 'number'].includes(typeof value)).bail()
        .notEmpty()
        .withMessage("Age is required")
        .isInt({ min: 18, max: 120 })
        .withMessage("Age must be between 18 and 120"),
    body("verificationType").isString().bail()
        .trim()
        .notEmpty()
        .withMessage("Verification type is required")
        .isIn([
            "pan",
            "aadhaar",
        ])
        .withMessage("Invalid verification type"),
    body("verificationValue").isString().bail().custom((value, { req }) => {
        switch (req.body.verificationType) {
            case "pan":
                if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(value.toUpperCase())) {
                    throw new Error("Invalid PAN number");
                }
                break;

            case "aadhaar":
                if (!/^\d{12}$/.test(value)) {
                    throw new Error("Aadhaar must contain exactly 12 digits");
                }
                break;
        }

        return true;
    }),
    body("address").isString().bail()
        .trim()
        .notEmpty()
        .withMessage("Address is required")
        .isLength({ min: 10, max: 500 })
        .withMessage("Address must be between 10 and 500 characters"),
];
