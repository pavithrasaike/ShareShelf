import { body } from 'express-validator';

export const createBorrowRules = [
  body('itemId').isMongoId().withMessage('Invalid item reference'),
  body('startDate')
    .isISO8601()
    .withMessage('A valid start date is required')
    .toDate(),
  body('returnDate')
    .isISO8601()
    .withMessage('A valid expected return date is required')
    .toDate(),
  body('message')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Message must be 500 characters or fewer'),
];
