import legalRouter from '../modules/legal/routes/v1/legal.routes.js';
import express from 'express';
import channelRouter from '../modules/channel/routes/v1/channel.routes.js';
import identityRouter from '../modules/identity/routes/v1/identity.routes.js';
import { csrfProtection } from '../middleware/csrf.middleware.js';
import { authenticate } from '../middleware/authenticate.middleware.js';
import { requireAdmin } from '../middleware/requireAdmin.middleware.js';
import { createAdminRouter } from '../modules/admin/routes/v1/admin.routes.js';

const router = express.Router();

router.use('/v1/legal', legalRouter);
router.use('/v1/auth', identityRouter);
router.use('/v1/channels', channelRouter);
router.use('/v1/user', identityRouter);
router.use("/v1/admin", createAdminRouter({
    authenticate,
    requireAdmin,
    mutationGuards: [csrfProtection],
    getActorId: req => req.user.userId
}));
export default router;
