import nodemailer from 'nodemailer';
import { formatReadableDate } from '../utils/dateUtils.js';

let cachedTransporter = null;

const isSmtpConfigured = () => {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
};

const getTransporter = () => {
  if (!isSmtpConfigured()) return null;

  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return cachedTransporter;
};

/**
 * Sends an email via Nodemailer. Never throws to callers; returns delivery status object
 * so failed email delivery never breaks committed database transactions.
 */
const sendEmail = async ({ to, subject, text, html }) => {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn(`[EmailService] SMTP not configured. Skipping email "${subject}" to ${to}.`);
    return { sent: false, skipped: true, reason: 'SMTP not configured' };
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || `"SubTrack" <${process.env.SMTP_USER}>`,
      to,
      subject,
      text,
      html,
    });
    return { sent: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[EmailService] Failed to send "${subject}" to ${to}:`, error.message);
    return { sent: false, skipped: false, reason: error.message };
  }
};

export const sendActivationEmail = async ({
  to,
  name,
  planName,
  amount,
  startDate,
  expiryDate,
  transactionId,
}) => {
  const startFormatted = formatReadableDate(startDate);
  const expiryFormatted = formatReadableDate(expiryDate);

  return sendEmail({
    to,
    subject: `SubTrack: Your ${planName} Subscription is Now Active!`,
    text: `Hi ${name},\n\nGreat news! Your payment (Txn ID: ${transactionId}) of Rs. ${amount} has been approved.\n\nPlan: ${planName}\nStart Date: ${startFormatted}\nExpiry Date: ${expiryFormatted}\n\nThank you for choosing SubTrack!`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #0f172a; margin-top: 0;">Subscription Activated!</h2>
        <p style="color: #334155;">Hi <strong>${name}</strong>,</p>
        <p style="color: #334155;">Your payment has been verified and approved. Your subscription is now active.</p>
        <div style="background: #f8fafc; padding: 16px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 6px 0;"><strong>Plan:</strong> ${planName}</p>
          <p style="margin: 6px 0;"><strong>Amount Paid:</strong> ₹${amount}</p>
          <p style="margin: 6px 0;"><strong>Transaction ID:</strong> ${transactionId}</p>
          <p style="margin: 6px 0;"><strong>Start Date:</strong> ${startFormatted} IST</p>
          <p style="margin: 6px 0;"><strong>Expiry Date:</strong> ${expiryFormatted} IST</p>
        </div>
        <p style="color: #64748b; font-size: 13px;">You will receive automated reminders 7 days, 3 days, and 1 day before your plan expires.</p>
      </div>
    `,
  });
};

export const sendRejectionEmail = async ({
  to,
  name,
  planName,
  amount,
  transactionId,
  reason,
}) => {
  return sendEmail({
    to,
    subject: `SubTrack: Payment Update for ${planName}`,
    text: `Hi ${name},\n\nYour payment (Txn ID: ${transactionId}) of Rs. ${amount} for ${planName} could not be approved.\nReason: ${reason}\n\nPlease verify your transaction details and submit a new payment request from your SubTrack dashboard.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #dc2626; margin-top: 0;">Payment Not Approved</h2>
        <p style="color: #334155;">Hi <strong>${name}</strong>,</p>
        <p style="color: #334155;">Unfortunately, your payment submission could not be verified.</p>
        <div style="background: #fef2f2; padding: 16px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 6px 0;"><strong>Plan:</strong> ${planName}</p>
          <p style="margin: 6px 0;"><strong>Amount:</strong> ₹${amount}</p>
          <p style="margin: 6px 0;"><strong>Transaction ID:</strong> ${transactionId}</p>
          <p style="margin: 6px 0;"><strong>Reason:</strong> ${reason}</p>
        </div>
        <p style="color: #334155;">Please re-check your payment reference and submit again from your dashboard.</p>
      </div>
    `,
  });
};

export const sendExpiryReminderEmail = async ({
  to,
  name,
  planName,
  expiryDate,
  daysRemaining,
}) => {
  const expiryFormatted = formatReadableDate(expiryDate);
  const dayLabel = daysRemaining === 1 ? '1 day' : `${daysRemaining} days`;

  return sendEmail({
    to,
    subject: `SubTrack Reminder: Your ${planName} plan expires in ${dayLabel}`,
    text: `Hi ${name},\n\nThis is a reminder that your ${planName} subscription will expire in ${dayLabel} (on ${expiryFormatted} IST).\n\nPlease renew your plan from your SubTrack dashboard to avoid service interruption.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #d97706; margin-top: 0;">Subscription Expiring in ${dayLabel}</h2>
        <p style="color: #334155;">Hi <strong>${name}</strong>,</p>
        <p style="color: #334155;">Your <strong>${planName}</strong> subscription is scheduled to expire soon.</p>
        <div style="background: #fffbeb; padding: 16px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 6px 0;"><strong>Plan:</strong> ${planName}</p>
          <p style="margin: 6px 0;"><strong>Time Remaining:</strong> ${dayLabel}</p>
          <p style="margin: 6px 0;"><strong>Expiry Date:</strong> ${expiryFormatted} IST</p>
        </div>
        <p style="color: #334155;">Log in to your SubTrack dashboard to submit a renewal payment.</p>
      </div>
    `,
  });
};
