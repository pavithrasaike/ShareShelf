import { body } from 'express-validator';
import { CATEGORIES, CONDITIONS } from '../models/Item.js';

/**
 * Shared rules for create (required fields) and update (fields optional).
 * Multipart form fields arrive as strings, so numeric checks use isInt.
 */
const itemRules = (isUpdate) => {
  const field = (chain) => (isUpdate ? chain.optional() : chain);
  return [
    field(body('title').trim().isLength({ min: 3, max: 120 }).withMessage('Item name must be 3–120 characters')),
    field(body('description').trim().isLength({ min: 10, max: 2000 }).withMessage('Description must be 10–2000 characters')),
    field(body('category').isIn(CATEGORIES).withMessage('Please choose a valid category')),
    field(body('condition').isIn(CONDITIONS).withMessage('Please choose a valid condition')),
    field(body('city').trim().notEmpty().withMessage('City is required').isLength({ max: 100 })),
    body('area').optional({ values: 'falsy' }).trim().isLength({ max: 100 }).withMessage('Area is too long'),
    field(
      body('maxBorrowDays')
        .isInt({ min: 1, max: 90 })
        .withMessage('Maximum borrowing duration must be between 1 and 90 days')
    ),
    body('lendingInstructions')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Lending instructions must be 1000 characters or fewer'),
    body('availability')
      .optional()
      .isIn(['Available', 'Unavailable'])
      .withMessage('Availability can only be set to Available or Unavailable'),
  ];
};

export const createItemRules = itemRules(false);
export const updateItemRules = itemRules(true);
