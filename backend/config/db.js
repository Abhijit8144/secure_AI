const mongoose = require('mongoose');
const config = require('./env');
const logger = require('../utils/logger');

const connectDB = async () => {
  try {
    mongoose.set('strictQuery', true);
    const conn = await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 10000
    });
    logger.info(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    let parsedInfo = {};
    try {
      const u = new URL(config.mongoUri);
      parsedInfo = { user: u.username || '(none)', host: u.host, db: u.pathname };
    } catch {
      parsedInfo = { uriValid: false };
    }
    logger.error('MongoDB connection error', { message: error.message, ...parsedInfo });
    throw error;
  }
};

module.exports = connectDB;

