const app = require('../backend/src/app');
const connectDB = require('../backend/src/config/db');

/**
 * Vercel Serverless Function entrypoint wrapping the Express API.
 */
module.exports = async (req, res) => {
  try {
    if (!req.url || !req.url.startsWith('/api/health')) {
      await connectDB();
    }
    return app(req, res);
  } catch (err) {
    console.error('[Vercel API Handler Error]:', err);
    return res.status(500).json({
      success: false,
      message: 'Backend service unavailable. Please verify MONGODB_URI and network access.',
    });
  }
};
