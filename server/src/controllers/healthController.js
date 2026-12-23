import mongoose from 'mongoose';
import { isCloudinaryConfigured } from '../config/env.js';

export const getHealth = (_req, res) => {
  const dbState = mongoose.connection.readyState;
  const dbStatusMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  res.json({
    success: true,
    status: 'ok',
    uptimeSeconds: Math.round(process.uptime()),
    database: dbStatusMap[dbState] || 'unknown',
    cloudStorageConfigured: isCloudinaryConfigured(),
    timestamp: new Date().toISOString(),
  });
};
