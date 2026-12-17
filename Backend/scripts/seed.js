import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Plan from '../models/Plan.js';

dotenv.config();

const DEFAULT_PLANS = [
  {
    name: 'Basic',
    price: 299,
    duration: 30,
    description: 'Ideal starter plan for monthly subscription access.',
    features: ['Subscription access', 'Email notifications', '30-day validity'],
    isActive: true,
  },
  {
    name: 'Pro',
    price: 799,
    duration: 90,
    description: 'Quarterly plan designed for consistent long-term access.',
    features: ['Subscription access', 'Email notifications', 'Priority verification', '90-day validity'],
    isActive: true,
  },
  {
    name: 'Premium',
    price: 2499,
    duration: 365,
    description: 'Full-year subscription with maximum cost savings.',
    features: [
      'Subscription access',
      'Email notifications',
      'Priority verification',
      '365-day annual validity',
    ],
    isActive: true,
  },
];

const seedDatabase = async () => {
  await connectDB();

  try {
    // 1. Seed Admin Account
    const adminEmail = 'admin@subtrack.com';
    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
      admin = await User.create({
        name: 'SubTrack Admin',
        email: adminEmail,
        password: 'Admin@123',
        role: 'admin',
      });
      console.log(`Created admin user: ${adminEmail} / Admin@123`);
    } else {
      console.log(`Admin user already exists: ${adminEmail}`);
    }

    // 2. Seed Demo Client Account
    const clientEmail = 'client@subtrack.com';
    let client = await User.findOne({ email: clientEmail });
    if (!client) {
      client = await User.create({
        name: 'Demo Client',
        email: clientEmail,
        password: 'Client@123',
        role: 'client',
      });
      console.log(`Created client user: ${clientEmail} / Client@123`);
    } else {
      console.log(`Client user already exists: ${clientEmail}`);
    }

    // 3. Seed Default Subscription Plans
    for (const planData of DEFAULT_PLANS) {
      const existingPlan = await Plan.findOne({ name: planData.name });
      if (!existingPlan) {
        await Plan.create(planData);
        console.log(`Created plan: ${planData.name} (₹${planData.price} / ${planData.duration} days)`);
      } else {
        console.log(`Plan already exists: ${planData.name}`);
      }
    }

    console.log('Database seeding complete.');
  } catch (error) {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedDatabase();
