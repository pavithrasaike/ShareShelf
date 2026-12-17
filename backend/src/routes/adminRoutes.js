import { Router } from 'express';
import {
  getStats,
  getUsers,
  updateUserStatus,
  getAllItems,
  removeItem,
  getAllBorrowRequests,
} from '../controllers/adminController.js';
import { protect } from '../middleware/authMiddleware.js';
import { adminOnly } from '../middleware/adminMiddleware.js';

const router = Router();

// Every admin route requires a logged-in user with the admin role, checked on the server.
router.use(protect, adminOnly);

router.get('/stats', getStats);
router.get('/users', getUsers);
router.patch('/users/:id/status', updateUserStatus);
router.get('/items', getAllItems);
router.delete('/items/:id', removeItem);
router.get('/borrow-requests', getAllBorrowRequests);

export default router;
