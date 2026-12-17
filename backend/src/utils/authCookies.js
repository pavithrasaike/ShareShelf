import jwt from 'jsonwebtoken';

export const COOKIE_NAME = 'shareshelf_token';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const isProd = () => process.env.NODE_ENV === 'production';

/**
 * Production frontend (Vercel) and API (Render) are on different sites, so the
 * cookie must be SameSite=None and Secure. Locally we use Lax over http.
 */
const cookieOptions = () => ({
  httpOnly: true,
  secure: isProd(),
  sameSite: isProd() ? 'none' : 'lax',
  path: '/',
});

export const signToken = (user) =>
  jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

export const setAuthCookie = (res, user) => {
  res.cookie(COOKIE_NAME, signToken(user), { ...cookieOptions(), maxAge: SEVEN_DAYS_MS });
};

export const clearAuthCookie = (res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions());
};
