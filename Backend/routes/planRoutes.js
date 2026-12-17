import express from 'express';
import { getPlans } from '../controllers/planController.js';

const router = express.Router();

/**
 * @swagger
 * /api/plans:
 *   get:
 *     summary: Get all available subscription plans
 *     tags: [Plans]
 *     responses:
 *       200:
 *         description: List of subscription plans
 */
router.get('/', getPlans);

export default router;
