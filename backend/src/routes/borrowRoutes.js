import { Router } from 'express';
import {
  createBorrowRequest,
  getSentRequests,
  getReceivedRequests,
  getRequestById,
  approveRequest,
  rejectRequest,
  cancelRequest,
  markReturned,
} from '../controllers/borrowController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { createBorrowRules } from '../validators/borrowValidator.js';

const router = Router();

router.use(protect);

router.post('/', createBorrowRules, validate, createBorrowRequest);
router.get('/sent', getSentRequests);
router.get('/received', getReceivedRequests);
router.get('/:id', getRequestById);
router.patch('/:id/approve', approveRequest);
router.patch('/:id/reject', rejectRequest);
router.patch('/:id/cancel', cancelRequest);
router.patch('/:id/return', markReturned);

export default router;
