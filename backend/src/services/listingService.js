import BorrowRequest from '../models/BorrowRequest.js';
import Item from '../models/Item.js';
import { ApiError } from '../utils/ApiError.js';
import { deleteImage } from './cloudinaryService.js';
import { createNotification } from './notificationService.js';
import { BOOKING_HOLD_STATUSES } from './borrowStatusService.js';

/**
 * Removes a listing and its photos. Refuses if the item is booked or on loan,
 * because that would break an agreement with another member. Pending requests
 * are cancelled and their borrowers are notified.
 */
export const deleteListingCascade = async (item, { notifyOwnerReason } = {}) => {
  const committed = await BorrowRequest.exists({
    item: item._id,
    status: { $in: BOOKING_HOLD_STATUSES },
  });
  if (committed) {
    throw new ApiError(409, 'This listing has approved or active borrowing requests and cannot be deleted');
  }

  const pending = await BorrowRequest.find({ item: item._id, status: 'Pending' });
  if (pending.length > 0) {
    await BorrowRequest.updateMany(
      { _id: { $in: pending.map((p) => p._id) } },
      { $set: { status: 'Cancelled', respondedAt: new Date() } }
    );
    await Promise.all(
      pending.map((p) =>
        createNotification({
          recipient: p.borrower,
          title: 'Request cancelled',
          message: `"${item.title}" is no longer listed on ShareShelf.`,
          relatedRequest: p._id,
        })
      )
    );
  }

  await Promise.all(item.images.map((img) => deleteImage(img.publicId)));
  await Item.deleteOne({ _id: item._id });

  if (notifyOwnerReason) {
    await createNotification({
      recipient: item.owner,
      title: 'Listing removed',
      message: `"${item.title}" was removed by a moderator: ${notifyOwnerReason}`,
    });
  }
};
