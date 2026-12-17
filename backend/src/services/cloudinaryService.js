import cloudinary from '../config/cloudinary.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Streams an image buffer to Cloudinary. Images are capped at 1200px on the
 * long edge to keep storage and page weight small.
 */
export const uploadImage = (buffer, folder) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ width: 1200, height: 1200, crop: 'limit' }],
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary upload failed:', error.message);
          return reject(new ApiError(502, 'Image upload failed. Please try again.'));
        }
        return resolve(result);
      }
    );
    stream.end(buffer);
  });

/**
 * Best-effort deletion. A failed cleanup is logged but never fails the request.
 */
export const deleteImage = async (publicId) => {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.warn('Cloudinary cleanup failed:', error.message);
  }
};
