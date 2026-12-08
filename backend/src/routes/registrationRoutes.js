import express from 'express';
import {
  registerForEvent,
  submitPaymentProof,
  getMyRegistrations,
  cancelRegistration,
  getEventAttendees,
  getOrganizerPayments,
  reviewPayment,
} from '../controllers/registrationController.js';
import { protect, authorize } from '../middleware/auth.js';
import { uploadPaymentScreenshot } from '../middleware/upload.js';

const router = express.Router();

// Student Endpoints
router.post('/register', protect, authorize('student'), registerForEvent);
router.post(
  '/submit-payment-proof',
  protect,
  authorize('student'),
  uploadPaymentScreenshot,
  submitPaymentProof
);
router.get('/my-registrations', protect, authorize('student'), getMyRegistrations);
router.post('/:id/cancel', protect, authorize('student'), cancelRegistration);

// Organizer & Admin Endpoints
router.get('/organizer/payments', protect, authorize('organizer', 'admin'), getOrganizerPayments);
router.patch('/:id/review-payment', protect, authorize('organizer', 'admin'), reviewPayment);
router.get('/event/:eventId/attendees', protect, authorize('organizer', 'admin'), getEventAttendees);

export default router;
