import express from 'express';
import {
  getPublicEvents,
  getEventById,
  createEvent,
  updateEvent,
  submitForApproval,
  cancelEvent,
  deleteEvent,
  getMyEventsOrganizer,
} from '../controllers/eventController.js';
import { protect, authorize, requireVerifiedOrganizer } from '../middleware/auth.js';
import { uploadEventMedia } from '../middleware/upload.js';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

const router = express.Router();

// Optional authentication helper for public endpoints
const optionalAuth = async (req, res, next) => {
  try {
    let token = req.cookies?.token;
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (token) {
      const secret = process.env.JWT_SECRET || 'smart_event_hub_fallback_secret_key';
      const decoded = jwt.verify(token, secret);
      const user = await User.findById(decoded.id);
      if (user && user.accountStatus !== 'suspended') {
        req.user = user;
      }
    }
  } catch {
    // Ignore invalid optional tokens
  }
  next();
};

// Public Discovery
router.get('/', getPublicEvents);
router.get('/organizer/my-events', protect, authorize('organizer', 'admin'), getMyEventsOrganizer);
router.get('/:id', optionalAuth, getEventById);

// Organizer & Admin Protected Actions
router.post(
  '/',
  protect,
  authorize('organizer', 'admin'),
  requireVerifiedOrganizer,
  uploadEventMedia,
  createEvent
);

router.put(
  '/:id',
  protect,
  authorize('organizer', 'admin'),
  uploadEventMedia,
  updateEvent
);

router.post('/:id/submit', protect, authorize('organizer', 'admin'), submitForApproval);
router.post('/:id/cancel', protect, authorize('organizer', 'admin'), cancelEvent);
router.delete('/:id', protect, authorize('organizer', 'admin'), deleteEvent);

export default router;
