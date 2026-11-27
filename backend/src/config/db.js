const mongoose = require('mongoose');

let memoryServer = null;

const connectDB = async () => {
  const targetUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/heritage_connect';
  try {
    const conn = await mongoose.connect(targetUri, {
      serverSelectionTimeoutMS: 10000,
    });
    const isAtlas = conn.connection.host && conn.connection.host.includes('mongodb.net');
    const location = isAtlas ? 'MongoDB Atlas (Cloud Cluster)' : `Local MongoDB @ ${conn.connection.host}:${conn.connection.port}`;
    console.log(`[MongoDB] Connected to database: ${conn.connection.name} via ${location}`);
    return conn;
  } catch (error) {
    console.warn(`[MongoDB Warning]: Could not connect to external MongoDB at ${targetUri} (${error.message})`);

    // In development or test, fall back to embedded MongoMemoryServer
    if (process.env.NODE_ENV !== 'production') {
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

    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
  }
};

module.exports = connectDB;
