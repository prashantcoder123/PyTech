import dns from 'node:dns';
import mongoose from 'mongoose';

const MONGO_OPTIONS = {
  serverSelectionTimeoutMS: 10000,
};

/**
 * Connects to MongoDB Atlas using MONGODB_URI from environment variables.
 * Automatically retries with public DNS (8.8.8.8, 1.1.1.1) if local DNS refuses SRV queries.
 */
const connectDB = async () => {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri || uri.includes('<db_username>') || uri.includes('<cluster-name>')) {
    console.error(
      'ERROR: Valid MongoDB Atlas MONGODB_URI is required in .env (do not use local MongoDB).'
    );
    process.exit(1);
  }

  if (uri.startsWith('mongodb://localhost') || uri.startsWith('mongodb://127.0.0.1')) {
    console.error(
      'ERROR: Local MongoDB URI detected. Please configure a MongoDB Atlas connection string (mongodb+srv://...).'
    );
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri, MONGO_OPTIONS);
    console.log(`MongoDB Atlas connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    const isSrvDnsError =
      uri.startsWith('mongodb+srv://') &&
      (error.message.includes('querySrv') ||
        error.code === 'ECONNREFUSED' ||
        error.code === 'ESERVFAIL');

    if (isSrvDnsError) {
      try {
        console.warn(
          'Local DNS refused MongoDB Atlas SRV lookup. Retrying with public DNS (8.8.8.8, 1.1.1.1)...'
        );
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        const conn = await mongoose.connect(uri, MONGO_OPTIONS);
        console.log(`MongoDB Atlas connected: ${conn.connection.host}/${conn.connection.name}`);
        return;
      } catch (retryError) {
        console.error(`MongoDB Atlas connection error: ${retryError.message}`);
        console.error(
          'Tip: Check Atlas Network Access (allow 0.0.0.0/0 or your IP) or switch to the standard non-SRV mongodb:// Atlas connection string in Atlas -> Connect -> Drivers (Node.js 2.2.12 or later).'
        );
        process.exit(1);
      }
    }

    console.error(`MongoDB Atlas connection error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
