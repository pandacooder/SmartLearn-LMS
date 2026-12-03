const app = require('../backend/src/app');
const { connectDB } = require('../backend/src/config/db');

let dbPromise = null;

async function ensureDB() {
  if (!dbPromise) {
    dbPromise = connectDB().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

module.exports = async (req, res) => {
  try {
    await ensureDB();
    return app(req, res);
  } catch (err) {
    console.error('[Vercel API] Request failed:', err);
    return res.status(500).json({
      message: 'Database connection failed. Please verify MONGO_URI in Vercel environment variables.',
    });
  }
};
