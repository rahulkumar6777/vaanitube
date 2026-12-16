import express from 'express';
import { initRegisterValidator, verifyRegisterViewerValidator, initRegisterCreatorValidation } from '../../validators/register.validator.js';
import { initRegisterViewerController, verifyRegisterController, initRegisterCreatorController } from '../../controllers/register.controller.js';
import { uploadImage, handleUploadError } from '../../../../middleware/multer.middleware.js';
import { loginValidator } from '../../validators/login.validator.js';
import { loginController } from '../../controllers/login.js';
import { authGuard, authLimit } from '../../../../middleware/auth.middleware.js';
import { verifyJwt } from '../../../../middleware/verifyJwt.middleware.js';
import { refreshTokenController, logoutController, logoutAllController } from '../../controllers/refreshToken.controller.js';
import { FEATURE_FLAGS } from '../../../platform/feature-flags/feature-flags.constants.js';
import { featureGate } from '../../../platform/feature-flags/feature-gate.middleware.js';
import { requireDependencies } from '../../../platform/health/dependency-gate.middleware.js';
import { maintenanceGate } from '../../../platform/maintenance/maintenance.middleware.js';


const router = express.Router();
const requireAccountDependencies = requireDependencies('mongodb', 'redis');


router.use(authGuard);
router.use('/register', requireAccountDependencies, maintenanceGate("write"), authLimit('register', 30, 600), featureGate(FEATURE_FLAGS.REGISTRATION));

// register for viewer
router.post('/register/viewer-init', initRegisterValidator, initRegisterViewerController);

// register for creator
router.post('/register/creator-init', authLimit('upload', 6, 600), requireDependencies('storage'), uploadImage.array("verificationPhotos", 2), handleUploadError, initRegisterCreatorValidation, initRegisterCreatorController);

// verify register
router.post('/register/verify', verifyRegisterViewerValidator, verifyRegisterController);

router.post(
    '/login',
    requireAccountDependencies,
    maintenanceGate('read'),
    authLimit('login', 40, 900),
    featureGate(FEATURE_FLAGS.LOGIN),
    loginValidator,
    authLimit('email', 10, 900, true),
    loginController
);
router.route('/refresh/token')
    .head((_req, res) => res.sendStatus(405))
    .get(requireAccountDependencies, maintenanceGate("read"), authLimit('refresh', 60, 60), refreshTokenController)
    .post(requireAccountDependencies, maintenanceGate("read"), authLimit('refresh', 60, 60), refreshTokenController);

router.post('/logout', requireDependencies('redis'), authLimit('logout', 30, 60), logoutController);
router.post('/logout-all', requireAccountDependencies, authLimit('logout', 30, 60), verifyJwt, logoutAllController);



export default router;
