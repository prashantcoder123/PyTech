import Payment from '../models/Payment.js';
import Plan from '../models/Plan.js';

/**
 * @desc    Submit manual payment details for a plan
 * @route   POST /api/payments
 * @access  Private (Client)
 */
export const submitPayment = async (req, res, next) => {
  try {
    const { planId, transactionId, paymentMethod, notes } = req.body;

    const plan = await Plan.findById(planId);
    if (!plan || !plan.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Selected subscription plan not found or inactive.',
      });
    }

    const normalizedTxnId = transactionId.trim();
    const duplicateTxn = await Payment.findOne({ transactionId: normalizedTxnId });
    if (duplicateTxn) {
      return res.status(409).json({
        success: false,
        message: 'This transaction ID has already been submitted.',
      });
    }

    // Derive amount from the authoritative plan record on the server
    const payment = await Payment.create({
      userId: req.user._id,
      planId: plan._id,
      amount: plan.price,
      transactionId: normalizedTxnId,
      paymentMethod: paymentMethod || 'UPI',
      notes: notes?.trim() || '',
      status: 'pending',
    });

    await payment.populate('planId', 'name price duration');

    res.status(201).json({
      success: true,
      message: 'Payment submitted successfully and is awaiting admin verification.',
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get payment history of the logged-in user
 * @route   GET /api/payments/me
 * @access  Private
 */
export const getMyPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find({ userId: req.user._id })
      .populate('planId', 'name price duration')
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
