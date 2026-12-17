import { body } from 'express-validator';

export const registerRules = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Full name must be between 2 and 80 characters'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .bail()
    .isLength({ max: 254 })
    .withMessage('Email is too long'),
  body('password')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be between 8 and 128 characters'),
  body('confirmPassword')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match'),
  body('phone')
    .optional({ values: 'falsy' })
    .matches(/^\+?[\d\s()-]{6,20}$/)
    .withMessage('Please provide a valid phone number'),
  body('city').trim().notEmpty().withMessage('City is required').isLength({ max: 100 }),
  body('area').optional({ values: 'falsy' }).trim().isLength({ max: 100 }).withMessage('Area is too long'),
];

export const loginRules = [
  body('email').trim().isEmail().withMessage('Please provide a valid email address'),
  body('password').notEmpty().withMessage('Password is required'),
];

export const profileRules = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Full name must be between 2 and 80 characters'),
  body('phone')
    .optional({ values: 'falsy' })
    .matches(/^\+?[\d\s()-]{6,20}$/)
    .withMessage('Please provide a valid phone number'),
  body('city').optional().trim().notEmpty().withMessage('City cannot be empty').isLength({ max: 100 }),
  body('area').optional({ values: 'falsy' }).trim().isLength({ max: 100 }),
];
