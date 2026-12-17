const app = require('../server/server.js');
const connectDB = require('../server/config/db.js');

module.exports = async (req, res) => {
  // Static assets must not open an Atlas pool in each serverless instance.
  const pathname = req.url.split('?')[0];
  const staticAsset = ['GET', 'HEAD'].includes(req.method) && !pathname.startsWith('/api/') && /\.(?:css|js|png|jpe?g|webp|gif|svg|ico|woff2?|ttf)$/i.test(pathname);
  if (staticAsset) return app(req, res);
  const databaseRoute = pathname.startsWith('/api/') && !pathname.startsWith('/api/tools/');
  const cataloguePage = pathname === '/' || /^\/(?:colleges|compare|shortlist|choice-list)(?:\/|$)/.test(pathname) || ['/sitemap.xml', '/health'].includes(pathname);
  if (databaseRoute || (process.env.MONGODB_URI && cataloguePage)) {
    try {
      await connectDB();
      await require('../server/services/collegeUpdates').ensureApprovedColleges().catch(error => console.error('College snapshot sync failed:', error.message));
    } catch (error) {
      console.error('Database connection error:', error.message);
      if (databaseRoute) return res.status(503).json({ success: false, error: 'Online service temporarily unavailable. Please try again or contact our team.' });
    }
  }
  return app(req, res);
};
