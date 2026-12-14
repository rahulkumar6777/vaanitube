import express from 'express';
import { verifyJwt } from '../../../../middleware/verifyJwt.middleware.js';
import { initChannelPaymentController, verifyChannelPaymentController } from '../../controllers/createChannel.controller.js';
import { initChannelPayment } from '../../validators/channel.validator.js';
import { FEATURE_FLAGS } from '../../../platform/feature-flags/feature-flags.constants.js';
import { featureGate } from '../../../platform/feature-flags/feature-gate.middleware.js';

const router = express.Router();

router.post(
    '/payment/init',
    verifyJwt,
    featureGate(FEATURE_FLAGS.CHANNEL_CREATION, FEATURE_FLAGS.PAYMENTS),
    initChannelPayment,
    initChannelPaymentController
);
// Existing orders can still be verified when new orders are paused.
router.post('/payment/verify', verifyJwt, verifyChannelPaymentController);

export default router;
