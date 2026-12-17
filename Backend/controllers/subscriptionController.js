import Subscription from '../models/Subscription.js';

/**
 * @desc    Get subscriptions for the logged-in client
 * @route   GET /api/subscriptions/me
 * @access  Private
 */
export const getMySubscriptions = async (req, res, next) => {
  try {
    // Sync any past-due active subscriptions for accurate status display
    await Subscription.updateMany(
      {
        userId: req.user._id,
        status: 'active',
        expiryDate: { $lt: new Date() },
      },
      { $set: { status: 'expired' } }
    );

    const subscriptions = await Subscription.find({ userId: req.user._id })
      .populate('planId', 'name price duration description features')
      .populate('paymentId', 'transactionId amount paymentMethod status createdAt')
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
