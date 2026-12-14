import express from 'express';
import { createHealthController } from '../../../platform/health/health.controller.js';
import { getRedis } from '../../../../config/redis/redis.js';
import { createHealthService } from '../../../platform/health/health.service.js';

const router = express.Router();


const healthService = createHealthService({
    redisPing: () => getRedis().ping()
});
const healthController = createHealthController(healthService);


router.get("/health", healthController.details)

export default router;
