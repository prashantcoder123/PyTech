import mongoose from 'mongoose';
import User from '../models/User.js';
import Plan from '../models/Plan.js';
import Payment from '../models/Payment.js';
import Subscription from '../models/Subscription.js';
import { calculateExpiryDate } from '../utils/dateUtils.js';
import { sendActivationEmail, sendRejectionEmail } from '../services/emailService.js';

/**
 * @desc    Get all registered users (Admin)
 * @route   GET /api/admin/users
 * @access  Private/Admin
 */
export const getAllUsers = async (_req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all payment requests (Admin)
 * @route   GET /api/admin/payments
 * @access  Private/Admin
 */
export const getAllPayments = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status && ['pending', 'approved', 'rejected'].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const payments = await Payment.find(filter)
      .populate('userId', 'name email role')
      .populate('planId', 'name price duration')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: payments.length,
      data: payments,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Approve a pending payment and activate subscription atomically inside a MongoDB transaction
 * @route   PATCH /api/admin/payments/:id/approve
 * @access  Private/Admin
 */
export const approvePayment = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    let approvedPayment = null;
    let activatedSubscription = null;
    let targetUser = null;
    let targetPlan = null;

    await session.withTransaction(async () => {
      // Atomic conditional update prevents concurrent double-approvals
      const payment = await Payment.findOneAndUpdate(
        { _id: req.params.id, status: 'pending' },
        {
          $set: {
            status: 'approved',
            reviewedBy: req.user._id,
            reviewedAt: new Date(),
            rejectionReason: '',
          },
        },
        { new: true, session }
      );

      if (!payment) {
        const existing = await Payment.findById(req.params.id).session(session);
        if (!existing) {
          const err = new Error('Payment record not found.');
          err.statusCode = 404;
          throw err;
        }
        const err = new Error(`Payment has already been ${existing.status}.`);
        err.statusCode = 409;
        throw err;
      }

      const plan = await Plan.findById(payment.planId).session(session);
      if (!plan) {
        const err = new Error('Associated subscription plan no longer exists.');
        err.statusCode = 404;
        throw err;
      }

      const user = await User.findById(payment.userId).session(session);
      if (!user) {
        const err = new Error('Associated user account no longer exists.');
        err.statusCode = 404;
        throw err;
      }

      const startDate = new Date();
      const expiryDate = calculateExpiryDate(startDate, plan.duration);

      const [subscription] = await Subscription.create(
        [
          {
            userId: user._id,
            planId: plan._id,
            paymentId: payment._id,
            startDate,
            expiryDate,
            status: 'active',
            remindersSent: [],
          },
        ],
        { session }
      );

      approvedPayment = payment;
      activatedSubscription = subscription;
      targetUser = user;
      targetPlan = plan;
    });

    // Send email after transaction commits so email issues never roll back committed data
    const emailStatus = await sendActivationEmail({
      to: targetUser.email,
      name: targetUser.name,
      planName: targetPlan.name,
      amount: approvedPayment.amount,
      startDate: activatedSubscription.startDate,
      expiryDate: activatedSubscription.expiryDate,
      transactionId: approvedPayment.transactionId,
    });

    await approvedPayment.populate([
      { path: 'userId', select: 'name email' },
      { path: 'planId', select: 'name price duration' },
    ]);
    await activatedSubscription.populate([
      { path: 'userId', select: 'name email' },
      { path: 'planId', select: 'name price duration' },
    ]);

    res.status(200).json({
      success: true,
      message: 'Payment approved and subscription activated.',
      data: {
        payment: approvedPayment,
        subscription: activatedSubscription,
      },
      emailStatus,
    });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
};

/**
 * @desc    Reject a pending payment with reason
 * @route   PATCH /api/admin/payments/:id/reject
 * @access  Private/Admin
 */
export const rejectPayment = async (req, res, next) => {
  try {
    const reason = req.body.rejectionReason?.trim();
    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is required.',
      });
    }

    const payment = await Payment.findOneAndUpdate(
      { _id: req.params.id, status: 'pending' },
      {
        $set: {
          status: 'rejected',
          rejectionReason: reason,
          reviewedBy: req.user._id,
          reviewedAt: new Date(),
        },
      },
      { new: true }
    )
      .populate('userId', 'name email')
      .populate('planId', 'name price duration');

    if (!payment) {
      const existing = await Payment.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Payment record not found.' });
      }
      return res.status(409).json({
        success: false,
        message: `Payment has already been ${existing.status}.`,
      });
    }

    const emailStatus = await sendRejectionEmail({
      to: payment.userId.email,
      name: payment.userId.name,
      planName: payment.planId?.name || 'Subscription Plan',
      amount: payment.amount,
      transactionId: payment.transactionId,
      reason,
    });

    res.status(200).json({
      success: true,
      message: 'Payment rejected.',
      data: payment,
      emailStatus,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new subscription plan (Admin)
 * @route   POST /api/admin/plans
 * @access  Private/Admin
 */
export const createPlan = async (req, res, next) => {
  try {
    const { name, price, duration, description, features, isActive } = req.body;

    const normalizedFeatures = Array.isArray(features)
      ? features.map((f) => String(f).trim()).filter(Boolean)
      : [];

    const plan = await Plan.create({
      name: name.trim(),
      price: Number(price),
      duration: Number(duration),
      description: description.trim(),
      features: normalizedFeatures,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    res.status(201).json({
      success: true,
      message: 'Plan created successfully.',
      data: plan,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an existing subscription plan (Admin)
 * @route   PUT /api/admin/plans/:id
 * @access  Private/Admin
 */
export const updatePlan = async (req, res, next) => {
  try {
    const updates = {};
    const { name, price, duration, description, features, isActive } = req.body;

    if (name !== undefined) updates.name = name.trim();
    if (price !== undefined) updates.price = Number(price);
    if (duration !== undefined) updates.duration = Number(duration);
    if (description !== undefined) updates.description = description.trim();
    if (features !== undefined) {
      updates.features = Array.isArray(features)
        ? features.map((f) => String(f).trim()).filter(Boolean)
        : [];
    }
    if (isActive !== undefined) updates.isActive = Boolean(isActive);

    const plan = await Plan.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!plan) {
      return res.status(404).json({ success: false, message: 'Plan not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Plan updated successfully.',
      data: plan,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a subscription plan (Admin)
 * @route   DELETE /api/admin/plans/:id
 * @access  Private/Admin
 */
export const deletePlan = async (req, res, next) => {
  try {
    const activeSubsCount = await Subscription.countDocuments({
      planId: req.params.id,
      status: 'active',
    });

    if (activeSubsCount > 0) {
      return res.status(409).json({
        success: false,
        message: 'Cannot delete a plan with active subscriptions. Deactivate it instead.',
      });
    }

    const plan = await Plan.findByIdAndDelete(req.params.id);
    if (!plan) {
      return res.status(404).json({ success: false, message: 'Plan not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Plan deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all subscriptions (Admin)
 * @route   GET /api/admin/subscriptions
 * @access  Private/Admin
 */
export const getAllSubscriptions = async (req, res, next) => {
  try {
    await Subscription.updateMany(
      { status: 'active', expiryDate: { $lt: new Date() } },
      { $set: { status: 'expired' } }
    );

    const filter = {};
    if (req.query.status && ['active', 'expired', 'cancelled'].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const subscriptions = await Subscription.find(filter)
      .populate('userId', 'name email')
      .populate('planId', 'name price duration')
      .populate('paymentId', 'transactionId amount paymentMethod')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: subscriptions.length,
      data: subscriptions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel an active subscription (Admin)
 * @route   PATCH /api/admin/subscriptions/:id/cancel
 * @access  Private/Admin
 */
export const cancelSubscription = async (req, res, next) => {
  try {
    const subscription = await Subscription.findOneAndUpdate(
      { _id: req.params.id, status: 'active' },
      {
        $set: {
          status: 'cancelled',
          cancelledBy: req.user._id,
          cancelledAt: new Date(),
        },
      },
      { new: true }
    )
      .populate('userId', 'name email')
      .populate('planId', 'name price duration');

    if (!subscription) {
      const existing = await Subscription.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Subscription not found.' });
      }
      return res.status(409).json({
        success: false,
        message: `Only active subscriptions can be cancelled (current status: ${existing.status}).`,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Subscription cancelled successfully.',
      data: subscription,
    });
  } catch (error) {
    next(error);
  }
};
