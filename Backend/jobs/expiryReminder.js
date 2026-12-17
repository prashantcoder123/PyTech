import cron from 'node-cron';
import Subscription from '../models/Subscription.js';
import { getRemainingDays } from '../utils/dateUtils.js';
import { sendExpiryReminderEmail } from '../services/emailService.js';

const REMINDER_DAYS = [7, 3, 1];

/**
 * Marks past-due subscriptions as expired and sends 7, 3, and 1 day expiry reminders.
 * Idempotent via atomic remindersSent updates to prevent duplicate emails.
 */
export const runExpiryCheck = async () => {
  const now = new Date();
  const summary = {
    expiredCount: 0,
    remindersSent: 0,
    remindersFailed: 0,
  };

  try {
    const expireResult = await Subscription.updateMany(
      { status: 'active', expiryDate: { $lt: now } },
      { $set: { status: 'expired' } }
    );
    summary.expiredCount = expireResult.modifiedCount || 0;

    const activeSubscriptions = await Subscription.find({
      status: 'active',
      expiryDate: { $gte: now },
    })
      .populate('userId', 'name email')
      .populate('planId', 'name');

    for (const sub of activeSubscriptions) {
      if (!sub.userId || !sub.planId) continue;

      const daysRemaining = getRemainingDays(sub.expiryDate, now);
      if (!REMINDER_DAYS.includes(daysRemaining)) continue;
      if (sub.remindersSent.includes(daysRemaining)) continue;

      // Atomically claim this reminder milestone to prevent duplicate sends across concurrent runs
      const claimed = await Subscription.findOneAndUpdate(
        {
          _id: sub._id,
          status: 'active',
          remindersSent: { $ne: daysRemaining },
        },
        { $addToSet: { remindersSent: daysRemaining } },
        { new: true }
      );

      if (!claimed) continue;

      const emailResult = await sendExpiryReminderEmail({
        to: sub.userId.email,
        name: sub.userId.name,
        planName: sub.planId.name,
        expiryDate: sub.expiryDate,
        daysRemaining,
      });

      if (emailResult.sent) {
        summary.remindersSent += 1;
      } else {
        // Roll back claim so reminder can be retried once SMTP is available
        await Subscription.updateOne(
          { _id: sub._id },
          { $pull: { remindersSent: daysRemaining } }
        );
        summary.remindersFailed += 1;
      }
    }

    console.log(
      `[ExpiryJob] Completed at ${now.toISOString()} — Expired: ${summary.expiredCount}, Reminders sent: ${summary.remindersSent}, Failed/Skipped: ${summary.remindersFailed}`
    );
  } catch (error) {
    console.error('[ExpiryJob] Error during expiry check:', error.message);
  }

  return summary;
};

/**
 * Starts daily in-process cron job at 09:00 AM IST.
 */
export const startExpiryReminderJob = () => {
  if (process.env.ENABLE_IN_PROCESS_CRON === 'false') {
    console.log('[ExpiryJob] In-process cron disabled (use external scheduler endpoint).');
    return null;
  }

  const task = cron.schedule(
    '0 9 * * *',
    async () => {
      await runExpiryCheck();
    },
    {
      timezone: 'Asia/Kolkata',
    }
  );

  console.log('[ExpiryJob] Scheduled daily expiry & reminder job (09:00 AM IST).');
  return task;
};
