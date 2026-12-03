const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

let memoryServer = null;
let cleanupRegistered = false;

/**
 * Connect to MongoDB using MONGO_URI first.
 * If no local/remote MongoDB instance is reachable and USE_EMBEDDED_MONGO !== 'false',
 * automatically launches an embedded MongoDB server via mongodb-memory-server with
 * persistent wiredTiger storage at backend/.mongodb-data.
 */
async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smartlearn';

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
    console.log(`[DB] Connected to external MongoDB: ${uri}`);
    registerCleanup();
    return mongoose.connection;
  } catch (err) {
    if (
      process.env.USE_EMBEDDED_MONGO === 'false' ||
      (process.env.VERCEL && process.env.USE_EMBEDDED_MONGO !== 'true')
    ) {
      console.error('[DB] Failed to connect to MongoDB:', err.message);
      throw err;
    }

    console.warn(`[DB] External MongoDB unreachable (${err.message}). Starting embedded MongoDB...`);
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const dbPath = path.resolve(__dirname, '../../.mongodb-data');
    fs.mkdirSync(dbPath, { recursive: true });

    try {
      memoryServer = await MongoMemoryServer.create({
        instance: {
          dbName: 'smartlearn',
          dbPath,
          storageEngine: 'wiredTiger',
        },
      });
      console.log(`[DB] Embedded MongoDB running with persistent storage at ${dbPath}`);
    } catch (persistErr) {
      console.warn(
        `[DB] Persistent dbPath startup failed (${persistErr.message}). Falling back to ephemeral in-memory MongoDB...`
      );
      memoryServer = await MongoMemoryServer.create({
        instance: { dbName: 'smartlearn' },
      });
      console.log('[DB] Embedded MongoDB running in ephemeral in-memory mode');
    }

    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    registerCleanup();
    return mongoose.connection;
  }
}

async function disconnectDB() {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    if (memoryServer) {
      await memoryServer.stop();
      memoryServer = null;
    }
  } catch (err) {
    console.error('[DB] Error during disconnect:', err.message);
  }
}

function registerCleanup() {
  if (cleanupRegistered) return;
  cleanupRegistered = true;

  const shutdown = async (signal) => {
    console.log(`[DB] Received ${signal}. Closing database connection...`);
    await disconnectDB();
    process.exit(0);
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

module.exports = { connectDB, disconnectDB };
