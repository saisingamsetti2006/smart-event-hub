import { Attendance } from '../models/Attendance.js';
import { Registration } from '../models/Registration.js';
import { Event } from '../models/Event.js';
import { Notification } from '../models/Notification.js';

/**
 * Mark Attendance Manually (Organizer / Admin)
 * Verifies that the registration is Confirmed and (for paid events) that payment is Verified.
 * Prevents duplicate attendance records.
 */
export const markAttendance = async (req, res, next) => {
  try {
    const { eventId, registrationId } = req.body;

    if (!eventId || !registrationId) {
      return res.status(400).json({
        success: false,
        message: 'Event ID and Registration ID are required.',
      });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.',
      });
    }

    const isOrganizer = event.organizerId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOrganizer && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to mark attendance for this event.',
      });
    }

    const registration = await Registration.findById(registrationId)
      .populate('studentId', 'name email department college collegeRegistrationNumber studentIdNumber phone');

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration record not found.',
      });
    }

    if (registration.eventId.toString() !== eventId.toString()) {
      return res.status(400).json({
        success: false,
        message: 'This registration does not correspond to the specified event.',
      });
    }

    // Eligibility Rule 1: Registration must be Confirmed
    const isConfirmed =
      registration.status === 'Confirmed' || registration.status === 'confirmed';
    if (!isConfirmed) {
      return res.status(400).json({
        success: false,
        message: `Cannot mark attendance: Registration status is "${registration.status}". Only Confirmed registrations are eligible.`,
      });
    }

    // Eligibility Rule 2: For paid events, Payment must be Verified
    if ((event.fee || 0) > 0 && registration.paymentStatus !== 'Verified') {
      return res.status(400).json({
        success: false,
        message: `Cannot mark attendance: Payment status is "${registration.paymentStatus}". Payment must be Verified before marking attendance.`,
      });
    }

    // Eligibility Rule 3: Check if Attendance is ALREADY Recorded (One-time attendance enforcement)
    const existingAttendance = await Attendance.findOne({
      registrationId: registration._id,
    }).populate('markedBy', 'name');

    if (existingAttendance) {
      return res.status(409).json({
        success: false,
        message: `Student already marked present on ${new Date(
          existingAttendance.attendedAt
        ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} by ${
          existingAttendance.markedBy?.name || 'an organizer'
        }.`,
        attendedAt: existingAttendance.attendedAt,
        student: registration.studentId,
      });
    }

    // Create Attendance Record
    const attendance = await Attendance.create({
      eventId: event._id,
      studentId: registration.studentId._id,
      registrationId: registration._id,
      attendedAt: new Date(),
      markedBy: req.user._id,
      checkedInBy: req.user._id,
    });

    // Notify Student
    await Notification.create({
      userId: registration.studentId._id,
      title: `Attendance Marked: ${event.title}`,
      message: `Your attendance has been officially marked as Present for ${event.title}. You are now eligible to submit your feedback!`,
      type: 'attendance',
      link: `/events/${event._id}`,
    });

    const totalAttended = await Attendance.countDocuments({ eventId: event._id });
    const totalConfirmed = await Registration.countDocuments({
      eventId: event._id,
      status: { $in: ['Confirmed', 'confirmed'] },
    });

    res.status(200).json({
      success: true,
      message: `Successfully marked Present for ${registration.studentId?.name || 'student'}.`,
      attendance: {
        id: attendance._id,
        attendedAt: attendance.attendedAt,
        markedBy: {
          id: req.user._id,
          name: req.user.name,
        },
        student: registration.studentId,
      },
      stats: {
        totalAttended,
        totalConfirmed,
        attendanceRate: totalConfirmed > 0 ? Math.round((totalAttended / totalConfirmed) * 100) : 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get Attendance Records for an Event (Organizer / Admin)
 */
export const getEventAttendanceRecords = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const isOrganizer = event.organizerId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOrganizer && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view attendance data for this event.',
      });
    }

    const records = await Attendance.find({ eventId })
      .populate('studentId', 'name email department college collegeRegistrationNumber studentIdNumber phone avatar')
      .populate('markedBy', 'name email')
      .sort({ attendedAt: -1 });

    const totalConfirmed = await Registration.countDocuments({
      eventId,
      status: { $in: ['Confirmed', 'confirmed'] },
    });

    res.status(200).json({
      success: true,
      event: {
        id: event._id,
        title: event.title,
        capacity: event.capacity,
        totalConfirmed,
        totalAttended: records.length,
        attendanceRate: totalConfirmed > 0 ? Math.round((records.length / totalConfirmed) * 100) : 0,
      },
      records,
    });
  } catch (error) {
    next(error);
  }
};
