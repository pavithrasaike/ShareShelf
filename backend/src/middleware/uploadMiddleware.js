import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';
import { MAX_IMAGES } from '../models/Item.js';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const imageFilter = (_req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) return cb(null, true);
  return cb(new ApiError(400, 'Only JPG, PNG or WEBP images are allowed'));
};

// Files stay in memory and are streamed to Cloudinary; nothing is written to disk.
const baseOptions = { storage: multer.memoryStorage(), fileFilter: imageFilter };

export const uploadListingImages = multer({
  ...baseOptions,
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_IMAGES },
}).array('images', MAX_IMAGES);

export const uploadProfileImage = multer({
  ...baseOptions,
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
}).single('profileImage');
