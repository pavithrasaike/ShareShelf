import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { COOKIE_NAME } from '../utils/authCookies.js';

/**
 * Requires a valid session cookie. The user is re-read from the database on
 * every request so suspensions and role changes take effect immediately.
 */
export const protect = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) throw new ApiError(401, 'Please log in to continue');

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'Your session has expired. Please log in again');
  }

  const user = await User.findById(decoded.id);
  if (!user) throw new ApiError(401, 'Account not found. Please log in again');
  if (!user.isActive) throw new ApiError(403, 'Your account has been suspended');

  req.user = user;
  next();
});
