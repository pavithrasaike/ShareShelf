import User from '../models/User.js';
import Item from '../models/Item.js';
import BorrowRequest, { REQUEST_STATUSES } from '../models/BorrowRequest.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { syncBorrowStatuses } from '../services/borrowStatusService.js';
import { deleteListingCascade } from '../services/listingService.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parsePage = (query) => ({
  page: Math.max(parseInt(query.page, 10) || 1, 1),
  limit: Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 100),
});

const searchFilter = (q, fields) => {
  if (typeof q !== 'string' || !q.trim()) return {};
  const pattern = { $regex: escapeRegex(q.trim().slice(0, 100)), $options: 'i' };
  return { $or: fields.map((field) => ({ [field]: pattern })) };
};

export const getStats = asyncHandler(async (_req, res) => {
  await syncBorrowStatuses();

  const [totalUsers, totalListings, totalRequests, activeRequests, overdueRequests, recentRequests, recentUsers] =
    await Promise.all([
      User.countDocuments(),
      Item.countDocuments(),
      BorrowRequest.countDocuments(),
      BorrowRequest.countDocuments({ status: 'Active' }),
      BorrowRequest.countDocuments({ status: 'Overdue' }),
      BorrowRequest.find()
        .sort({ createdAt: -1 })
        .limit(8)
        .populate('item', 'title')
        .populate('borrower', 'name')
        .lean(),
      User.find().sort({ createdAt: -1 }).limit(5).select('name createdAt').lean(),
    ]);

  const activity = [
    ...recentRequests.map((r) => ({
      type: 'borrow_request',
      at: r.createdAt,
      text: `${r.borrower?.name ?? 'A member'} requested "${r.item?.title ?? 'a removed listing'}"`,
      status: r.status,
    })),
    ...recentUsers.map((u) => ({
      type: 'signup',
      at: u.createdAt,
      text: `${u.name} joined ShareShelf`,
      status: null,
    })),
  ]
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, 10);

  return sendSuccess(res, 200, 'Platform statistics fetched', {
    totals: { users: totalUsers, listings: totalListings, borrowRequests: totalRequests },
    active: activeRequests,
    overdue: overdueRequests,
    recentActivity: activity,
  });
});

export const getUsers = asyncHandler(async (req, res) => {
  const { page, limit } = parsePage(req.query);
  const filter = searchFilter(req.query.q, ['name', 'email']);
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  return sendSuccess(res, 200, 'Users fetched', {
    users,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

/**
 * Suspends or reactivates a member. Admins cannot suspend themselves or other admins.
 */
export const updateUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;
  if (typeof isActive !== 'boolean') throw new ApiError(400, 'isActive must be true or false');
  if (req.params.id === req.user._id.toString()) throw new ApiError(400, 'You cannot change your own status');

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin') throw new ApiError(400, 'Administrator accounts cannot be suspended');

  user.isActive = isActive;
  await user.save();
  return sendSuccess(res, 200, isActive ? 'User reactivated' : 'User suspended', { user });
});

export const getAllItems = asyncHandler(async (req, res) => {
  const { page, limit } = parsePage(req.query);
  const filter = searchFilter(req.query.q, ['title', 'city']);
  const [items, total] = await Promise.all([
    Item.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('owner', 'name email')
      .lean(),
    Item.countDocuments(filter),
  ]);
  return sendSuccess(res, 200, 'Listings fetched', {
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const removeItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Listing not found');

  const reason = typeof req.body?.reason === 'string' && req.body.reason.trim()
    ? req.body.reason.trim().slice(0, 300)
    : 'It did not meet ShareShelf community guidelines.';

  await deleteListingCascade(item, { notifyOwnerReason: reason });
  return sendSuccess(res, 200, 'Listing removed by moderator');
});

export const getAllBorrowRequests = asyncHandler(async (req, res) => {
  await syncBorrowStatuses();
  const { page, limit } = parsePage(req.query);
  const filter = {};
  if (req.query.status) {
    if (!REQUEST_STATUSES.includes(req.query.status)) throw new ApiError(400, 'Invalid status filter');
    filter.status = req.query.status;
  }

  const [requests, total] = await Promise.all([
    BorrowRequest.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('item', 'title city')
      .populate('borrower', 'name email')
      .populate('owner', 'name email')
      .lean(),
    BorrowRequest.countDocuments(filter),
  ]);

  return sendSuccess(res, 200, 'Borrow requests fetched', {
    requests,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});
