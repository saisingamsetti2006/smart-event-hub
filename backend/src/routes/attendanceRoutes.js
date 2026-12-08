import express from 'express';
import {
  markAttendance,
  getEventAttendanceRecords,
} from '../controllers/attendanceController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Attendance routes are restricted to event organizers and administrators
router.use(protect, authorize('organizer', 'admin'));

router.post('/mark', markAttendance);
router.get('/event/:eventId', getEventAttendanceRecords);

export default router;
