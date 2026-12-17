import BorrowRequest from '../models/BorrowRequest.js';
import Item from '../models/Item.js';

/** Statuses that hold an item for a period and therefore block overlapping bookings. */
export const BOOKING_HOLD_STATUSES = ['Approved', 'Active', 'Overdue'];

/**
 * Finds an existing booking that overlaps [startDate, returnDate) for an item.
 * Two periods overlap when each starts before the other ends.
 */
export const findOverlappingBooking = (itemId, startDate, returnDate, { excludeId, session } = {}) => {
  const filter = {
    item: itemId,
    status: { $in: BOOKING_HOLD_STATUSES },
    startDate: { $lt: returnDate },
    returnDate: { $gt: startDate },
  };
  if (excludeId) filter._id = { $ne: excludeId };
  return BorrowRequest.findOne(filter).session(session ?? null);
};

/**
 * Brings stored statuses in line with the clock and keeps item availability
 * consistent. Idempotent, so it is safe to call before any read.
 *   Approved (start reached) -> Active
 *   Active   (return date passed) -> Overdue
 *   Items with an Active/Overdue loan -> Currently Borrowed; otherwise -> Available
 */
export const syncBorrowStatuses = async () => {
  const now = new Date();

  await BorrowRequest.updateMany(
    { status: 'Approved', startDate: { $lte: now } },
    { $set: { status: 'Active' } }
  );
  await BorrowRequest.updateMany(
    { status: 'Active', returnDate: { $lt: now } },
    { $set: { status: 'Overdue' } }
  );

  const busyItemIds = await BorrowRequest.distinct('item', {
    status: { $in: ['Active', 'Overdue'] },
  });
  await Item.updateMany(
    { _id: { $in: busyItemIds }, availability: 'Available' },
    { $set: { availability: 'Currently Borrowed' } }
  );
  await Item.updateMany(
    { _id: { $nin: busyItemIds }, availability: 'Currently Borrowed' },
    { $set: { availability: 'Available' } }
  );
};
