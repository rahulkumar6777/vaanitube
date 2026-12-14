import legalRouter from '../modules/legal/routes/v1/legal.routes.js';
import express from 'express';
import channelRouter from '../modules/channel/routes/v1/channel.routes.js';
import identityRouter from '../modules/identity/routes/v1/identity.routes.js';
import adminRouter from '../modules/admin/routes/v1/admin.routes.js';

const router = express.Router();

router.use('/v1/legal', legalRouter);
router.use('/v1/auth', identityRouter);
router.use('/v1/channels', channelRouter);
router.use('/v1/user', identityRouter);
router.use('/v1/admin', adminRouter);
export default router;
