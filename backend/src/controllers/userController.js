import Item from '../models/Item.js';
import BorrowRequest from '../models/BorrowRequest.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { syncBorrowStatuses } from '../services/borrowStatusService.js';
import { uploadImage, deleteImage } from '../services/cloudinaryService.js';

const EDITABLE_FIELDS = ['name', 'phone', 'city', 'area'];

export const getProfile = (req, res) => sendSuccess(res, 200, 'Profile fetched', { user: req.user });

export const updateProfile = asyncHandler(async (req, res) => {
  // Whitelist: role, isActive, email and password cannot be changed here.
  for (const field of EDITABLE_FIELDS) {
    if (req.body[field] !== undefined) req.user[field] = req.body[field];
  }
  await req.user.save();
  return sendSuccess(res, 200, 'Profile updated', { user: req.user });
});

export const updateProfileImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Please choose an image to upload');

  const previousPublicId = req.user.profileImage?.publicId;
  const uploaded = await uploadImage(req.file.buffer, 'shareshelf/profiles');
  req.user.profileImage = { url: uploaded.secure_url, publicId: uploaded.public_id };
  await req.user.save();

  await deleteImage(previousPublicId);
  return sendSuccess(res, 200, 'Profile photo updated', { user: req.user });
});

export const getDashboard = asyncHandler(async (req, res) => {
  await syncBorrowStatuses();
  const userId = req.user._id;

  const [myListedItems, currentlyBorrowed, incomingRequests, outgoingRequests] = await Promise.all([
    Item.countDocuments({ owner: userId }),
    Item.countDocuments({ owner: userId, availability: 'Currently Borrowed' }),
    BorrowRequest.countDocuments({ owner: userId, status: 'Pending' }),
    BorrowRequest.countDocuments({ borrower: userId, status: 'Pending' }),
  ]);

  return sendSuccess(res, 200, 'Dashboard loaded', {
    stats: { myListedItems, currentlyBorrowed, incomingRequests, outgoingRequests },
  });
});
