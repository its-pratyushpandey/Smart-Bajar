import mongoose from 'mongoose';
import env from './env.js';

mongoose.set('strictQuery', true);

let listenersRegistered = false;
let connectionPromise = null;

const ensureListeners = () => {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    // eslint-disable-next-line no-console
    console.log('[db] MongoDB connected');
  });
  mongoose.connection.on('error', (err) => {
    connectionPromise = null;
    // eslint-disable-next-line no-console
    console.error('[db] MongoDB connection error:', err.message);
  });
  mongoose.connection.on('disconnected', () => {
    connectionPromise = null;
    // eslint-disable-next-line no-console
    console.warn('[db] MongoDB disconnected');
  });
};

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  ensureListeners();
  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(env.mongoUri, { serverSelectionTimeoutMS: 8000 })
      .then(() => mongoose.connection)
      .catch((err) => {
        connectionPromise = null;
        throw err;
      });
  }
  return connectionPromise;
};

export const disconnectDB = async () => {
  connectionPromise = null;
  await mongoose.disconnect();
};

export default connectDB;
