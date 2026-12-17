import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { setAuthCookie, clearAuthCookie } from '../utils/authCookies.js';
import { uploadImage } from '../services/cloudinaryService.js';

export const register = asyncHandler(async (req, res) => {
  const { name, password, phone = '', city, area = '' } = req.body;
  const email = req.body.email.toLowerCase();

  const exists = await User.exists({ email });
  if (exists) throw new ApiError(409, 'An account with this email already exists');

  let profileImage = { url: '', publicId: '' };
  if (req.file) {
    const uploaded = await uploadImage(req.file.buffer, 'shareshelf/profiles');
    profileImage = { url: uploaded.secure_url, publicId: uploaded.public_id };
  }

  // Role is never taken from the request body; new accounts are always "user".
  const user = await User.create({ name, email, password, phone, city, area, profileImage });
  setAuthCookie(res, user);
  return sendSuccess(res, 201, 'Registration successful', { user });
});

export const login = asyncHandler(async (req, res) => {
  const email = req.body.email.toLowerCase();
  const user = await User.findOne({ email }).select('+password');

  // Same message for unknown email and wrong password, so accounts cannot be enumerated.
  const valid = user && (await user.comparePassword(req.body.password));
  if (!valid) throw new ApiError(401, 'Invalid email or password');
  if (!user.isActive) throw new ApiError(403, 'Your account has been suspended');

  setAuthCookie(res, user);
  return sendSuccess(res, 200, 'Login successful', { user });
});

export const logout = (_req, res) => {
  clearAuthCookie(res);
  return sendSuccess(res, 200, 'Logged out successfully');
};

export const getMe = (req, res) => sendSuccess(res, 200, 'Current user fetched', { user: req.user });
