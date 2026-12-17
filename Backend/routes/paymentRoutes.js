import express from 'express';
import { body } from 'express-validator';
import { submitPayment, getMyPayments } from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/errorMiddleware.js';

const router = express.Router();

router.use(protect);

/**
 * @swagger
 * /api/payments:
 *   post:
 *     summary: Submit manual payment details for a subscription plan
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [planId, transactionId]
 *             properties:
 *               planId:
 *                 type: string
 *               transactionId:
 *                 type: string
 *                 example: UTR20261217998877
 *               paymentMethod:
 *                 type: string
 *                 enum: [UPI, Bank Transfer, Card, Other]
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Payment submitted
 *       409:
 *         description: Duplicate transaction ID
 */
router.post(
  '/',
  [
    body('planId').isMongoId().withMessage('Valid planId is required'),
    body('transactionId')
      .trim()
      .isLength({ min: 4, max: 100 })
      .withMessage('Transaction ID must be 4–100 characters'),
    body('paymentMethod')
      .optional()
      .isIn(['UPI', 'Bank Transfer', 'Card', 'Other'])
      .withMessage('Invalid payment method'),
    validateRequest,
  ],
  submitPayment
);

/**
 * @swagger
 * /api/payments/me:
 *   get:
 *     summary: Get payment history for the authenticated client
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Payment history retrieved
 */
router.get('/me', getMyPayments);

export default router;
