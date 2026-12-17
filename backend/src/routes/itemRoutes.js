import { Router } from 'express';
import {
  getItems,
  getMyListings,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
} from '../controllers/itemController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadListingImages } from '../middleware/uploadMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { createItemRules, updateItemRules } from '../validators/itemValidator.js';

const router = Router();

router.get('/', getItems);
// Declared before /:id so "my-listings" is not parsed as an id.
router.get('/my-listings', protect, getMyListings);
router.get('/:id', getItemById);
router.post('/', protect, uploadListingImages, createItemRules, validate, createItem);
router.put('/:id', protect, uploadListingImages, updateItemRules, validate, updateItem);
router.delete('/:id', protect, deleteItem);

export default router;
