import BorrowRequest from '../models/BorrowRequest.js';
import Item from '../models/Item.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { runInTransaction } from '../utils/transaction.js';
import { createNotification } from '../services/notificationService.js';
import { findOverlappingBooking, syncBorrowStatuses } from '../services/borrowStatusService.js';

const DAY_MS = 24 * 60 * 60 * 1000;

const DETAIL_ITEM = 'title images city area availability category condition';
const DETAIL_USER = 'name city area profileImage.url';

const withDetails = (query) =>
  query
    .populate('item', DETAIL_ITEM)
    .populate('borrower', DETAIL_USER)
    .populate('owner', DETAIL_USER);

const loadRequest = async (id) => {
  const request = await BorrowRequest.findById(id);
  if (!request) throw new ApiError(404, 'Borrow request not found');
  return request;
};

const requireOwner = (request, userId, message) => {
  if (!request.owner.equals(userId)) throw new ApiError(403, message);
};

/**
 * POST /api/borrow
 * Early validation for the borrower. The authoritative overlap check runs again at approval.
 */
export const createBorrowRequest = asyncHandler(async (req, res) => {
  const { itemId, startDate, returnDate, message = '' } = req.body;

  const item = await Item.findById(itemId);
  if (!item) throw new ApiError(404, 'Listing not found');
  if (item.owner.equals(req.user._id)) throw new ApiError(400, 'You cannot borrow your own item');
  if (item.availability === 'Unavailable') throw new ApiError(400, 'This item is currently unavailable');

  const start = new Date(startDate);
  const end = new Date(returnDate);
  // One-day grace: the browser sends local midnight (e.g. IST), which can be
  // the previous calendar day on a UTC server.
  const earliestAllowed = new Date(Date.now() - DAY_MS);
  if (start < earliestAllowed) throw new ApiError(400, 'Start date cannot be in the past');
  if (end <= start) throw new ApiError(400, 'Expected return date must be after start date');

  const days = Math.ceil((end - start) / DAY_MS);
  if (days > item.maxBorrowDays) {
    throw new ApiError(400, `Borrowing period cannot exceed ${item.maxBorrowDays} days for this item`);
  }

  const duplicate = await BorrowRequest.exists({ item: item._id, borrower: req.user._id, status: 'Pending' });
  if (duplicate) throw new ApiError(409, 'You already have a pending request for this item');

  const clash = await findOverlappingBooking(item._id, start, end);
  if (clash) throw new ApiError(409, 'This item is already booked for part of the selected dates');

  const request = await BorrowRequest.create({
    item: item._id,
    borrower: req.user._id,
    owner: item.owner,
    startDate: start,
    returnDate: end,
    message,
  });

  await createNotification({
    recipient: item.owner,
    title: 'New borrow request',
    message: `${req.user.name} asked to borrow "${item.title}".`,
    relatedRequest: request._id,
  });

  const created = await withDetails(BorrowRequest.findById(request._id));
  return sendSuccess(res, 201, 'Borrow request sent', { request: created });
});

export const getSentRequests = asyncHandler(async (req, res) => {
  await syncBorrowStatuses();
  const requests = await withDetails(
    BorrowRequest.find({ borrower: req.user._id }).sort({ createdAt: -1 })
  ).lean();
  return sendSuccess(res, 200, 'Your borrow requests fetched', { requests });
});

export const getReceivedRequests = asyncHandler(async (req, res) => {
  await syncBorrowStatuses();
  const requests = await withDetails(
    BorrowRequest.find({ owner: req.user._id }).sort({ createdAt: -1 })
  ).lean();
  return sendSuccess(res, 200, 'Incoming requests fetched', { requests });
});

export const getRequestById = asyncHandler(async (req, res) => {
  await syncBorrowStatuses();
  const request = await withDetails(BorrowRequest.findById(req.params.id)).lean();
  if (!request) throw new ApiError(404, 'Borrow request not found');

  const userId = req.user._id.toString();
  const isParty = request.borrower._id.toString() === userId || request.owner._id.toString() === userId;
  if (!isParty && req.user.role !== 'admin') throw new ApiError(403, 'You do not have access to this request');

  return sendSuccess(res, 200, 'Borrow request fetched', { request });
});

/**
 * PATCH /api/borrow/:id/approve
 * The overlap check and the status change run in one transaction. The item document
 * is written first, so two approvals for the same item conflict. One of them retries
 * and then sees the other approval.
 */
export const approveRequest = asyncHandler(async (req, res) => {
  const request = await loadRequest(req.params.id);
  requireOwner(request, req.user._id, 'Only the item owner can approve this request');
  if (request.status !== 'Pending') {
    throw new ApiError(400, `Only pending requests can be approved (current status: ${request.status})`);
  }

  await runInTransaction(async (session) => {
    await Item.updateOne({ _id: request.item }, { $inc: { lockVersion: 1 } }).session(session);

    const fresh = await BorrowRequest.findById(request._id).session(session);
    if (!fresh || fresh.status !== 'Pending') {
      throw new ApiError(409, 'This request is no longer pending');
    }

    const clash = await findOverlappingBooking(fresh.item, fresh.startDate, fresh.returnDate, {
      excludeId: fresh._id,
      session,
    });
    if (clash) throw new ApiError(409, 'These dates overlap a booking that is already approved');

    fresh.status = 'Approved';
    fresh.respondedAt = new Date();
    await fresh.save({ session });
  });

  await syncBorrowStatuses();
  const item = await Item.findById(request.item).select('title');
  await createNotification({
    recipient: request.borrower,
    title: 'Request approved',
    message: `Your request for "${item?.title ?? 'an item'}" was approved.`,
    relatedRequest: request._id,
  });

  const updated = await withDetails(BorrowRequest.findById(request._id)).lean();
  return sendSuccess(res, 200, 'Request approved', { request: updated });
});

export const rejectRequest = asyncHandler(async (req, res) => {
  const request = await loadRequest(req.params.id);
  requireOwner(request, req.user._id, 'Only the item owner can reject this request');
  if (request.status !== 'Pending') {
    throw new ApiError(400, `Only pending requests can be rejected (current status: ${request.status})`);
  }

  request.status = 'Rejected';
  request.respondedAt = new Date();
  await request.save();

  const item = await Item.findById(request.item).select('title');
  await createNotification({
    recipient: request.borrower,
    title: 'Request rejected',
    message: `Your request for "${item?.title ?? 'an item'}" was not approved.`,
    relatedRequest: request._id,
  });

  return sendSuccess(res, 200, 'Request rejected', { request });
});

/**
 * Borrower cancels before the loan starts. Owner is notified.
 */
export const cancelRequest = asyncHandler(async (req, res) => {
  const request = await loadRequest(req.params.id);
  if (!request.borrower.equals(req.user._id)) throw new ApiError(403, 'Only the borrower can cancel this request');
  if (!['Pending', 'Approved'].includes(request.status)) {
    throw new ApiError(400, `This request can no longer be cancelled (current status: ${request.status})`);
  }

  request.status = 'Cancelled';
  await request.save();
  await syncBorrowStatuses();

  const item = await Item.findById(request.item).select('title');
  await createNotification({
    recipient: request.owner,
    title: 'Request cancelled',
    message: `${req.user.name} cancelled their request for "${item?.title ?? 'an item'}".`,
    relatedRequest: request._id,
  });

  return sendSuccess(res, 200, 'Request cancelled', { request });
});

/**
 * Owner marks the item as returned. The listing becomes available again unless another loan is active.
 */
export const markReturned = asyncHandler(async (req, res) => {
  const request = await loadRequest(req.params.id);
  requireOwner(request, req.user._id, 'Only the item owner can mark this item as returned');
  if (!['Active', 'Overdue'].includes(request.status)) {
    throw new ApiError(400, `Only items on loan can be marked as returned (current status: ${request.status})`);
  }

  request.status = 'Returned';
  request.returnedAt = new Date();
  await request.save();
  await syncBorrowStatuses();

  const item = await Item.findById(request.item).select('title');
  await createNotification({
    recipient: request.borrower,
    title: 'Item returned',
    message: `"${item?.title ?? 'The item'}" was marked as returned. Thank you for sharing!`,
    relatedRequest: request._id,
  });

  return sendSuccess(res, 200, 'Item marked as returned', { request });
});
