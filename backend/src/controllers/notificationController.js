import Notification from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getNotifications = asyncHandler(async (req, res) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).limit(50).lean(),
    Notification.countDocuments({ recipient: req.user._id, isRead: false }),
  ]);
  return sendSuccess(res, 200, 'Notifications fetched', { notifications, unreadCount });
});

export const markAsRead = asyncHandler(async (req, res) => {
  // Filtering by recipient means users can only change their own notifications.
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { $set: { isRead: true } },
    { new: true }
  );
  if (!notification) throw new ApiError(404, 'Notification not found');
  return sendSuccess(res, 200, 'Notification marked as read', { notification });
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { recipient: req.user._id, isRead: false },
    { $set: { isRead: true } }
  );
  return sendSuccess(res, 200, 'All notifications marked as read', { updated: result.modifiedCount });
});
