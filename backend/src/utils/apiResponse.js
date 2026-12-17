/**
 * Standard success envelope: { success: true, message, data }.
 */
export const sendSuccess = (res, statusCode = 200, message = 'Operation successful', data = null) =>
  res.status(statusCode).json({ success: true, message, data });
