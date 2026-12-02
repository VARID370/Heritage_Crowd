const mongoose = require('mongoose');

let memoryServer = null;
let cachedConnectPromise = null;
let hasHealed = false;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (cachedConnectPromise) {
    return cachedConnectPromise;
  }

  const targetUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/heritage_connect';
  cachedConnectPromise = (async () => {
    try {
      const conn = await mongoose.connect(targetUri, {
        serverSelectionTimeoutMS: 10000,
      });
      const isAtlas = conn.connection.host && conn.connection.host.includes('mongodb.net');
      const location = isAtlas ? 'MongoDB Atlas (Cloud Cluster)' : `Local MongoDB @ ${conn.connection.host}:${conn.connection.port}`;
      console.log(`[MongoDB] Connected to database: ${conn.connection.name} via ${location}`);

      // Heal incorrect stock image URL for Amber Palace & Fort in existing databases (once per cold start)
      if (!hasHealed) {
        hasHealed = true;
        try {
          const BookableSite = require('../models/BookableSite');
          await BookableSite.updateMany(
            {
              $or: [
                { osmId: 'way/103233861', imageUrl: { $regex: 'photo-1598890777032-bde835ba27c2' } },
                { name: /amber/i, imageUrl: { $regex: 'photo-1598890777032-bde835ba27c2' } },
              ],
            },
            {
              $set: {
                imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/3/39/Amber_Fort%2C_Jaipur%2C_Rajasthan.JPG',
                imageAttribution: 'Wikimedia Commons (CC BY-SA)',
              },
            }
          );
        } catch (healErr) {
          // Non-critical startup check
        }
      }

      return conn;
    } catch (error) {
      cachedConnectPromise = null;
      console.warn(`[MongoDB Warning]: Could not connect to external MongoDB at ${targetUri} (${error.message})`);

      // In development or test (non-Vercel), fall back to embedded MongoMemoryServer
      if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
        try {
          console.log('[MongoDB] Starting embedded in-memory MongoDB server...');
          const { MongoMemoryServer } = require('mongodb-memory-server');
          memoryServer = await MongoMemoryServer.create({
            instance: {
              dbName: 'heritage_connect',
            },
          });
          const memUri = memoryServer.getUri();
          process.env.MONGODB_URI = memUri;
          const conn = await mongoose.connect(memUri);
          console.log(`[MongoDB] Connected to embedded in-memory MongoDB at ${memUri}`);

          // Seed demo accounts and initial bookable sites
          const seedData = require('../scripts/seed');
          await seedData();

          process.on('SIGINT', async () => {
            if (memoryServer) await memoryServer.stop();
            process.exit(0);
          });
          process.on('SIGTERM', async () => {
            if (memoryServer) await memoryServer.stop();
            process.exit(0);
          });

          return conn;
        } catch (memErr) {
          console.error(`[MongoDB Memory Server Error]: ${memErr.message}`);
        }
      }

      if (process.env.VERCEL) {
        throw error;
      }

      if (process.env.NODE_ENV === 'production') {
        process.exit(1);
      }
    }
  })();

  return cachedConnectPromise;
};

module.exports = connectDB;
