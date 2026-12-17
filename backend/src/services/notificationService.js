import Notification from '../models/Notification.js';

/**
 * Creates an in-app notification. Failures are logged and swallowed so a
 * notification problem never breaks the main workflow that triggered it.
 */
export const createNotification = async ({ recipient, title, message, relatedRequest = null }) => {
  try {
    await Notification.create({ recipient, title, message, relatedRequest });
  } catch (error) {
    console.error('Notification could not be created:', error.message);
  }
};
