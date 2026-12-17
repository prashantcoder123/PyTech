import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';

import connectDB from './config/db.js';
import swaggerSpec from './config/swagger.js';
import authRoutes from './routes/authRoutes.js';
import planRoutes from './routes/planRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import subscriptionRoutes from './routes/subscriptionRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { startExpiryReminderJob, runExpiryCheck } from './jobs/expiryReminder.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

dotenv.config();

const app = express();

const DEFAULT_ALLOWED_ORIGINS = [
  'https://multisystemsubscription.netlify.app',
  'http://localhost:5173',
];

const envOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',')
      .map((u) => u.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  : [];

const allowedOrigins = new Set([...DEFAULT_ALLOWED_ORIGINS, ...envOrigins]);

// Security & request parsing middleware
app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (allowedOrigins.has(normalized)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Health check
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'SubTrack API',
    timestamp: new Date().toISOString(),
  });
});

// Swagger API docs
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// External scheduler webhook (for deployments on platforms that sleep, e.g., Render free tier)
app.post('/api/jobs/expiry-check', async (req, res, next) => {
  try {
    const providedSecret = req.headers['x-cron-secret'];
    if (!process.env.CRON_SECRET || providedSecret !== process.env.CRON_SECRET) {
      return res.status(401).json({ success: false, message: 'Invalid cron secret.' });
    }
    const summary = await runExpiryCheck();
    res.status(200).json({ success: true, data: summary });
  } catch (error) {
    next(error);
  }
});

// Application routes
app.use('/api/auth', authRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/admin', adminRoutes);

// 404 & global error handler
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  startExpiryReminderJob();

  app.listen(PORT, () => {
    console.log(`SubTrack server running on port ${PORT}`);
    console.log(`Swagger docs available at http://localhost:${PORT}/api-docs`);
  });
};

startServer();
