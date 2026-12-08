import express from 'express';
import {
  getAdminDashboardStats,
  getPendingEvents,
  reviewEvent,
  getAllUsers,
  updateUserAccountStatus,
  reviewOrganizerVerification,
  removeEventAdmin,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Enforce admin role on all routes
router.use(protect, authorize('admin'));

router.get('/dashboard', getAdminDashboardStats);
router.get('/pending-events', getPendingEvents);
router.post('/events/:id/review', reviewEvent);
router.delete('/events/:id', removeEventAdmin);
router.get('/users', getAllUsers);
router.put('/users/:id/status', updateUserAccountStatus);
router.put('/users/:id/verify-organizer', reviewOrganizerVerification);

export default router;
