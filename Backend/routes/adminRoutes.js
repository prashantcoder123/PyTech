import express from 'express';
import { body, param } from 'express-validator';
import {
  getAllUsers,
  getAllPayments,
  approvePayment,
  rejectPayment,
  createPlan,
  updatePlan,
  deletePlan,
  getAllSubscriptions,
  cancelSubscription,
} from '../controllers/adminController.js';
import { runExpiryCheck } from '../jobs/expiryReminder.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/errorMiddleware.js';

const router = express.Router();

// Every admin route requires valid JWT and admin role
router.use(protect, authorize('admin'));

/**
 * @swagger
 * /api/admin/users:
 *   get:
 *     summary: Get all registered users (Admin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of users
 */
router.get('/users', getAllUsers);

/**
 * @swagger
 * /api/admin/payments:
 *   get:
 *     summary: Get all payment submissions (Admin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, approved, rejected]
 *     responses:
 *       200:
 *         description: List of payments
 */
router.get('/payments', getAllPayments);

/**
 * @swagger
 * /api/admin/payments/{id}/approve:
 *   patch:
 *     summary: Approve a pending payment and activate subscription (Admin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Payment approved and subscription activated
 *       409:
 *         description: Payment already processed
 */
router.patch(
  '/payments/:id/approve',
  [param('id').isMongoId().withMessage('Invalid payment ID'), validateRequest],
  approvePayment
);

/**
 * @swagger
 * /api/admin/payments/{id}/reject:
 *   patch:
 *     summary: Reject a pending payment with reason (Admin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [rejectionReason]
 *             properties:
 *               rejectionReason:
 *                 type: string
 *                 example: Transaction ID not found in bank statement
 *     responses:
 *       200:
 *         description: Payment rejected
 */
router.patch(
  '/payments/:id/reject',
  [
    param('id').isMongoId().withMessage('Invalid payment ID'),
    body('rejectionReason').trim().notEmpty().withMessage('Rejection reason is required'),
    validateRequest,
  ],
  rejectPayment
);

/**
 * @swagger
 * /api/admin/plans:
 *   post:
 *     summary: Create a new subscription plan (Admin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, price, duration, description]
 *             properties:
 *               name:
 *                 type: string
 *               price:
 *                 type: number
 *               duration:
 *                 type: number
 *               description:
 *                 type: string
 *               features:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       201:
 *         description: Plan created
 */
router.post(
  '/plans',
  [
    body('name').trim().notEmpty().withMessage('Plan name is required'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a non-negative number'),
    body('duration').isInt({ min: 1 }).withMessage('Duration must be at least 1 day'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    validateRequest,
  ],
  createPlan
);

/**
 * @swagger
 * /api/admin/plans/{id}:
 *   put:
 *     summary: Update a subscription plan (Admin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Plan updated
 */
router.put(
  '/plans/:id',
  [
    param('id').isMongoId().withMessage('Invalid plan ID'),
    body('price').optional().isFloat({ min: 0 }).withMessage('Price must be non-negative'),
    body('duration').optional().isInt({ min: 1 }).withMessage('Duration must be at least 1 day'),
    validateRequest,
  ],
  updatePlan
);

/**
 * @swagger
 * /api/admin/plans/{id}:
 *   delete:
 *     summary: Delete a subscription plan (Admin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Plan deleted
 */
router.delete(
  '/plans/:id',
  [param('id').isMongoId().withMessage('Invalid plan ID'), validateRequest],
  deletePlan
);

/**
 * @swagger
 * /api/admin/subscriptions:
 *   get:
 *     summary: Get all subscriptions (Admin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of subscriptions
 */
router.get('/subscriptions', getAllSubscriptions);

/**
 * @swagger
 * /api/admin/subscriptions/{id}/cancel:
 *   patch:
 *     summary: Cancel an active subscription (Admin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Subscription cancelled
 */
router.patch(
  '/subscriptions/:id/cancel',
  [param('id').isMongoId().withMessage('Invalid subscription ID'), validateRequest],
  cancelSubscription
);

/**
 * @swagger
 * /api/admin/jobs/run-expiry:
 *   post:
 *     summary: Manually trigger subscription expiry and reminder job (Admin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Job executed
 */
router.post('/jobs/run-expiry', async (_req, res, next) => {
  try {
    const summary = await runExpiryCheck();
    res.status(200).json({
      success: true,
      message: 'Expiry and reminder check completed.',
      data: summary,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
