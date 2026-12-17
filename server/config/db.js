const mongoose = require('mongoose');
let pendingConnection = null;
const requestedPoolSize = Number(process.env.MONGODB_MAX_POOL_SIZE);
const poolSize = Number.isInteger(requestedPoolSize) && requestedPoolSize >= 1 && requestedPoolSize <= 10 ? requestedPoolSize : 5;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return mongoose;
  if (pendingConnection) return pendingConnection;
  if (process.env.VERCEL && !process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI environment variable is missing in Vercel environment settings');
  }
  // Concurrent serverless requests share one connection attempt. A resolved
  // connection is not cached forever: disconnected instances must reconnect.
  pendingConnection = mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/btechhelpline', {
    // Vercel may run several function instances at once. Bound each instance's
    // pool so a burst cannot multiply into hundreds of Atlas connections.
    maxPoolSize: poolSize,
    minPoolSize: 0,
    maxConnecting: 2,
    maxIdleTimeMS: 30000,
    waitQueueTimeoutMS: 10000,
    serverSelectionTimeoutMS: 10000
  }).catch(error => {
    console.error('Database Connection Error:', error.message);
    if (!process.env.VERCEL) return null;
    throw error;
  }).finally(() => { pendingConnection = null; });
  return pendingConnection;
};
module.exports = connectDB;
