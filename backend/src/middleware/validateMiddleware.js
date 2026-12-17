import { validationResult } from 'express-validator';
import { ApiError } from '../utils/ApiError.js';

/**
 * Converts express-validator results into a 400 ApiError. Place after the rule chains.
 */
export const validate = (req, _res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  const messages = errors.array().map((e) => e.msg);
  return next(new ApiError(400, messages[0], messages));
};
