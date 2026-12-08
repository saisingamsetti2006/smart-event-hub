import express from 'express';
import { submitFeedback, getEventFeedback } from '../controllers/feedbackController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Publicly viewable feedback for an event
router.get('/event/:eventId', getEventFeedback);

// Students submit feedback (verified attendance strictly enforced in controller)
router.post('/', protect, authorize('student'), submitFeedback);

export default router;
