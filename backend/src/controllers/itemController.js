import Item, { CATEGORIES, CONDITIONS, AVAILABILITY, MAX_IMAGES } from '../models/Item.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { uploadImage, deleteImage } from '../services/cloudinaryService.js';
import { deleteListingCascade } from '../services/listingService.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const OWNER_FIELDS = 'name city area profileImage.url';

const parseFilter = (value, allowed, label) => {
  if (value === undefined || value === '') return undefined;
  if (!allowed.includes(value)) throw new ApiError(400, `Invalid ${label} filter`);
  return value;
};

/**
 * Public browse endpoint. All filtering, pagination and sorting run in MongoDB.
 */
export const getItems = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 48);

  const filter = {};
  if (typeof req.query.q === 'string' && req.query.q.trim()) {
    const term = req.query.q.trim().slice(0, 100);
    filter.title = { $regex: escapeRegex(term), $options: 'i' };
  }
  const category = parseFilter(req.query.category, CATEGORIES, 'category');
  const condition = parseFilter(req.query.condition, CONDITIONS, 'condition');
  const availability = parseFilter(req.query.availability, AVAILABILITY, 'availability');
  if (category) filter.category = category;
  if (condition) filter.condition = condition;
  if (availability) filter.availability = availability;
  if (typeof req.query.city === 'string' && req.query.city.trim()) {
    filter.city = { $regex: escapeRegex(req.query.city.trim().slice(0, 100)), $options: 'i' };
  }

  const [items, total] = await Promise.all([
    Item.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('owner', OWNER_FIELDS)
      .lean(),
    Item.countDocuments(filter),
  ]);

  return sendSuccess(res, 200, 'Listings fetched', {
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const getMyListings = asyncHandler(async (req, res) => {
  const items = await Item.find({ owner: req.user._id }).sort({ createdAt: -1 }).lean();
  return sendSuccess(res, 200, 'Your listings fetched', { items });
});

export const getItemById = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id).populate('owner', OWNER_FIELDS).lean();
  if (!item) throw new ApiError(404, 'Listing not found');
  return sendSuccess(res, 200, 'Listing fetched', { item });
});

export const createItem = asyncHandler(async (req, res) => {
  const files = req.files || [];
  if (files.length === 0) throw new ApiError(400, 'Please upload at least one photo of the item');

  const uploaded = await Promise.all(files.map((file) => uploadImage(file.buffer, 'shareshelf/items')));
  const images = uploaded.map((u) => ({ url: u.secure_url, publicId: u.public_id }));

  const { title, description, category, condition, city, area = '', lendingInstructions = '', maxBorrowDays } = req.body;
  try {
    // Owner always comes from the authenticated session, never from the request body.
    const item = await Item.create({
      title,
      description,
      category,
      condition,
      city,
      area,
      lendingInstructions,
      maxBorrowDays: Number(maxBorrowDays),
      images,
      owner: req.user._id,
    });
    return sendSuccess(res, 201, 'Listing created', { item });
  } catch (error) {
    await Promise.all(images.map((img) => deleteImage(img.publicId)));
    throw error;
  }
});

export const updateItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Listing not found');
  if (!item.owner.equals(req.user._id)) throw new ApiError(403, 'You can only edit your own listings');

  const editable = ['title', 'description', 'category', 'condition', 'city', 'area', 'lendingInstructions', 'maxBorrowDays'];
  for (const field of editable) {
    if (req.body[field] !== undefined) item[field] = req.body[field];
  }

  if (req.body.availability !== undefined) {
    if (item.availability === 'Currently Borrowed') {
      throw new ApiError(409, 'Availability cannot be changed while the item is on loan');
    }
    item.availability = req.body.availability;
  }

  // Photo management: keep existing photos not listed in removeImages, then add new uploads.
  let removeIds = [];
  if (req.body.removeImages) {
    try {
      removeIds = JSON.parse(req.body.removeImages);
    } catch {
      throw new ApiError(400, 'removeImages must be a JSON array of photo ids');
    }
    if (!Array.isArray(removeIds)) throw new ApiError(400, 'removeImages must be a JSON array of photo ids');
  }
  const removed = item.images.filter((img) => removeIds.includes(img.publicId));
  const kept = item.images.filter((img) => !removeIds.includes(img.publicId));
  const newFiles = req.files || [];

  if (kept.length + newFiles.length === 0) throw new ApiError(400, 'A listing needs at least one photo');
  if (kept.length + newFiles.length > MAX_IMAGES) {
    throw new ApiError(400, `A listing can have at most ${MAX_IMAGES} photos`);
  }

  const uploaded = await Promise.all(newFiles.map((f) => uploadImage(f.buffer, 'shareshelf/items')));
  item.images = [...kept, ...uploaded.map((u) => ({ url: u.secure_url, publicId: u.public_id }))];
  await item.save();

  await Promise.all(removed.map((img) => deleteImage(img.publicId)));
  return sendSuccess(res, 200, 'Listing updated', { item });
});

export const deleteItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Listing not found');
  if (!item.owner.equals(req.user._id)) throw new ApiError(403, 'You can only delete your own listings');

  await deleteListingCascade(item);
  return sendSuccess(res, 200, 'Listing deleted');
});
