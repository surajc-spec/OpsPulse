import mongoose from 'mongoose';

/**
 * Connect to MongoDB using the configured connection URI.
 * @param {string} uri
 */
export const connectDB = async (uri) => {
  if (!uri) {
    throw new Error('MONGO_URI is not defined');
  }

  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri);
  return conn;
};
