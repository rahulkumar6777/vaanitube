import express from 'express';
import {
    getLegalVersionsController,
    getTermsController,
    getPrivacyNoticeController
} from '../../controllers/legal.controller.js';
import { requireDependencies } from '../../../platform/health/dependency-gate.middleware.js';

const router = express.Router();
const requireMongo = requireDependencies('mongodb');

router.get('/', requireMongo, getLegalVersionsController);
router.get('/terms', requireMongo, getTermsController);
router.get('/privacy', requireMongo, getPrivacyNoticeController);

export default router;
