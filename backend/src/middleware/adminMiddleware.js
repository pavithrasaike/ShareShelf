import { ApiError } from '../utils/ApiError.js';

/**
 * Must run after `protect`. Checks the role stored on the server-side user record.
 */
export const adminOnly = (req, _res, next) => {
  if (req.user?.role !== 'admin') {
    return next(new ApiError(403, 'Administrator access required'));
  }
  return next();
};
