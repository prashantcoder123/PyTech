import Plan from '../models/Plan.js';

/**
 * @desc    Get all subscription plans
 * @route   GET /api/plans
 * @access  Public
 */
export const getPlans = async (req, res, next) => {
  try {
    const filter = req.query.all === 'true' ? {} : { isActive: true };
    const plans = await Plan.find(filter).sort({ price: 1 });

    res.status(200).json({
      success: true,
      count: plans.length,
      data: plans,
    });
  } catch (error) {
    next(error);
  }
};
