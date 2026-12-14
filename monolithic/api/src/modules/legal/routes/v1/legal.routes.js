import express from 'express';
import {
    getLegalVersionsController,
    getTermsController,
    getPrivacyNoticeController
} from '../../controllers/legal.controller.js';

const router = express.Router();

router.get('/', getLegalVersionsController);
router.get('/terms', getTermsController);
router.get('/privacy', getPrivacyNoticeController);

export default router;
