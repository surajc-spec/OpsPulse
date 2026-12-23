import mongoose from 'mongoose';
import { AppError } from './errorHandler.js';

/**
 * Validate req.body against a Zod schema.
 */
export const validateBody = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const details = result.error.issues.map(
      (issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`
    );
    return next(new AppError('Invalid request payload', 400, details));
  }
  req.body = result.data;
  next();
};

/**
 * Validate a route param is a valid MongoDB ObjectId.
 */
export const validateObjectId = (paramName = 'id') => (req, _res, next) => {
  const value = req.params[paramName];
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return next(new AppError(`Invalid ${paramName} format`, 400));
  }
  next();
};
