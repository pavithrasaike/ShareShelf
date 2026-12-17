import { Router } from 'express';
import { getProfile, updateProfile, updateProfileImage, getDashboard } from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadProfileImage } from '../middleware/uploadMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { profileRules } from '../validators/authValidator.js';

const router = Router();

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', profileRules, validate, updateProfile);
router.put('/profile-image', uploadProfileImage, updateProfileImage);
router.get('/dashboard', getDashboard);

export default router;
