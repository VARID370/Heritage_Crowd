const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let memServer = null;

beforeAll(async () => {
  if (!process.env.MONGODB_URI || process.env.MONGODB_URI.includes('127.0.0.1:27017')) {
    if (!memServer) {
      memServer = await MongoMemoryServer.create();
    }
    process.env.MONGODB_URI = memServer.getUri();
  }

  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGODB_URI);
  }
}, 30000);

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    try {
      await mongoose.disconnect();
    } catch (e) {}
  }
  if (memServer) {
    try {
      await memServer.stop();
      memServer = null;
    } catch (e) {}
  }
});
