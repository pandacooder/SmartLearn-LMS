const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const app = require('./app');
const { connectDB } = require('./config/db');
const User = require('./models/User');
const { seedDatabase } = require('./seed');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();

    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('[Server] Empty database detected. Seeding initial SmartLearn data...');
      await seedDatabase({ force: false });
    }

    app.listen(PORT, () => {
      console.log(`[Server] SmartLearn API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[Server] Startup failed:', err);
    process.exit(1);
  }
}

startServer();
