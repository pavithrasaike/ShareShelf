import { ApiError } from '../utils/ApiError.js';

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

/**
 * Cookie-based sessions are vulnerable to cross-site request forgery, so every
 * state-changing request must carry a custom header. Browsers cannot attach a
 * custom header to a cross-site form submission, and cross-origin fetch calls
 * with custom headers are blocked by CORS unless the origin is allowed.
 */
export const csrfGuard = (req, _res, next) => {
  if (SAFE_METHODS.includes(req.method)) return next();
  if (req.get('X-Requested-With') !== 'ShareShelf') {
    return next(new ApiError(403, 'Invalid request origin'));
  }
  return next();
};
