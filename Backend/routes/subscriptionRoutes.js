import express from 'express';
import { getMySubscriptions } from '../controllers/subscriptionController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * /api/subscriptions/me:
 *   get:
 *     summary: Get subscriptions for the authenticated client
 *     tags: [Subscriptions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Client subscriptions retrieved
 */
router.get('/me', protect, getMySubscriptions);

export default router;
