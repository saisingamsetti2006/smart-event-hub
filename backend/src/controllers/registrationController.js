import { Registration } from '../models/Registration.js';
import { Event } from '../models/Event.js';
import { Attendance } from '../models/Attendance.js';
import { Notification } from '../models/Notification.js';
import { uploadImage } from '../config/cloudinary.js';

/**
 * Register for a Free Event
 * Directly confirms registration (status: Confirmed, paymentStatus: Not Required).
 * Does not generate student QR ticket.
 */
export const registerForEvent = async (req, res, next) => {
  const { eventId } = req.body;
  const studentId = req.user._id;

  try {
    if (!eventId) {
      return res.status(400).json({ success: false, message: 'Event ID is required.' });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (event.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'This event is not published or open for registration.',
      });
    }

    // Check if event is paid
    if ((event.fee || 0) > 0) {
      return res.status(400).json({
        success: false,
        isPaid: true,
        message: 'This is a paid event. Please complete the UPI payment and upload payment proof to register.',
      });
    }

    const now = new Date();
    if (new Date(event.registrationDeadline) < now) {
      return res.status(400).json({
        success: false,
        message: 'Registration for this event has closed.',
      });
    }

    if (new Date(event.startDateTime) < now || new Date(event.endDateTime) < now) {
      return res.status(400).json({
        success: false,
        message: 'This event has already commenced or concluded.',
      });
    }

    // Check existing registration
    const existingRegistration = await Registration.findOne({ eventId, studentId });
    if (existingRegistration && (existingRegistration.status === 'Confirmed' || existingRegistration.status === 'confirmed')) {
      return res.status(409).json({
        success: false,
        message: 'You are already registered for this event.',
        registration: existingRegistration,
      });
    }

    // Atomic capacity increment to prevent overbooking
    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        status: 'approved',
        $expr: { $lt: ['$registeredCount', '$capacity'] },
      },
      {
        $inc: { registeredCount: 1 },
      },
      { new: true }
    );

    if (!updatedEvent) {
      return res.status(400).json({
        success: false,
        message: 'Sorry, this event has reached full capacity. No seats remaining.',
      });
    }

    let registration;
    try {
      if (existingRegistration) {
        existingRegistration.status = 'Confirmed';
        existingRegistration.paymentStatus = 'Not Required';
        existingRegistration.fee = 0;
        existingRegistration.registeredAt = new Date();
        existingRegistration.cancelledAt = undefined;
        registration = await existingRegistration.save();
      } else {
        registration = await Registration.create({
          eventId,
          studentId,
          status: 'Confirmed',
          paymentStatus: 'Not Required',
          fee: 0,
          registeredAt: new Date(),
        });
      }
    } catch (saveError) {
      await Event.findByIdAndUpdate(eventId, { $inc: { registeredCount: -1 } });
      throw saveError;
    }

    await registration.populate('eventId', 'title startDateTime endDateTime venue category posterUrl fee');

    await Notification.create({
      userId: studentId,
      title: `Registration Confirmed: ${event.title}`,
      message: `You are officially registered for ${event.title}. We look forward to seeing you at SRKR Engineering College!`,
      type: 'success',
      link: `/student/my-events`,
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful! Your seat is confirmed.',
      registration,
      event: {
        _id: event._id,
        title: event.title,
        registeredCount: updatedEvent.registeredCount,
        capacity: updatedEvent.capacity,
        seatsRemaining: Math.max(0, updatedEvent.capacity - updatedEvent.registeredCount),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Submit Payment Proof for Paid Event (Student)
 * Uploads UPI transaction reference ID and payment screenshot for manual organizer verification.
 */
export const submitPaymentProof = async (req, res, next) => {
  const { eventId, transactionId } = req.body;
  const studentId = req.user._id;

  try {
    if (!eventId) {
      return res.status(400).json({ success: false, message: 'Event ID is required.' });
    }

    if (!transactionId || transactionId.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'UPI Transaction/UTR reference number is required.',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Payment screenshot proof is required.',
      });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (event.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'This event is not published or open for registration.',
      });
    }

    if ((event.fee || 0) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'This is a free event. Please register directly without payment proof.',
      });
    }

    const now = new Date();
    if (new Date(event.registrationDeadline) < now) {
      return res.status(400).json({
        success: false,
        message: 'Registration deadline for this event has passed.',
      });
    }

    if (new Date(event.startDateTime) < now || new Date(event.endDateTime) < now) {
      return res.status(400).json({
        success: false,
        message: 'This event has already commenced or concluded.',
      });
    }

    if (event.registeredCount >= event.capacity) {
      return res.status(400).json({
        success: false,
        message: 'This event has reached full capacity.',
      });
    }

    // Upload screenshot securely
    const uploadResult = await uploadImage(req.file, 'smart_event_hub/payments');

    // Check existing registration
    const existingRegistration = await Registration.findOne({ eventId, studentId });
    let registration;

    if (existingRegistration) {
      if (
        (existingRegistration.status === 'Confirmed' || existingRegistration.status === 'confirmed') &&
        existingRegistration.paymentStatus === 'Verified'
      ) {
        return res.status(409).json({
          success: false,
          message: 'Your registration and payment have already been verified and confirmed.',
        });
      }

      // Safe update / resubmission
      existingRegistration.transactionId = transactionId.trim();
      existingRegistration.paymentScreenshotUrl = uploadResult.url;
      existingRegistration.paymentScreenshotPublicId = uploadResult.public_id;
      existingRegistration.fee = event.fee;
      existingRegistration.paymentStatus = 'Pending Verification';
      existingRegistration.status = 'Pending Payment Verification';
      existingRegistration.paymentSubmittedAt = new Date();
      existingRegistration.paymentRejectionReason = '';
      existingRegistration.cancelledAt = undefined;
      registration = await existingRegistration.save();
    } else {
      registration = await Registration.create({
        eventId,
        studentId,
        fee: event.fee,
        transactionId: transactionId.trim(),
        paymentScreenshotUrl: uploadResult.url,
        paymentScreenshotPublicId: uploadResult.public_id,
        paymentStatus: 'Pending Verification',
        status: 'Pending Payment Verification',
        paymentSubmittedAt: new Date(),
      });
    }

    await registration.populate('eventId', 'title fee startDateTime venue posterUrl organizerId');

    // Notify student
    await Notification.create({
      userId: studentId,
      title: `Payment Proof Submitted: ${event.title}`,
      message: 'Your payment proof has been submitted for manual verification. Waiting for organizer verification.',
      type: 'info',
      link: '/student/my-events',
    });

    // Notify event organizer
    await Notification.create({
      userId: event.organizerId,
      title: `New Payment Submission: ${event.title}`,
      message: `${req.user.name} submitted payment proof for verification (Txn: ${transactionId.trim()}).`,
      type: 'info',
      link: '/organizer/dashboard',
    });

    res.status(201).json({
      success: true,
      message: 'Payment proof submitted. Waiting for organizer verification.',
      registration,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get Student Registrations
 */
export const getMyRegistrations = async (req, res, next) => {
  try {
    const registrations = await Registration.find({ studentId: req.user._id })
      .populate({
        path: 'eventId',
        select:
          'title description posterUrl startDateTime endDateTime venue category status instructions organizerId fee paymentQrUrl upiId capacity registeredCount',
        populate: {
          path: 'organizerId',
          select: 'name email department phone',
        },
      })
      .sort({ createdAt: -1 });

    const registrationIds = registrations.map((r) => r._id);
    const attendances = await Attendance.find({
      registrationId: { $in: registrationIds },
    });

    const attendedRegistrationMap = new Map();
    attendances.forEach((att) => {
      attendedRegistrationMap.set(att.registrationId.toString(), att);
    });

    const enhancedRegistrations = registrations.map((reg) => {
      const regObj = reg.toObject();
      const attendance = attendedRegistrationMap.get(reg._id.toString());
      regObj.isAttended = Boolean(attendance);
      regObj.attendedAt = attendance?.attendedAt || null;
      return regObj;
    });

    res.status(200).json({
      success: true,
      count: enhancedRegistrations.length,
      registrations: enhancedRegistrations,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Cancel Registration (Student)
 */
export const cancelRegistration = async (req, res, next) => {
  try {
    const registration = await Registration.findOne({
      _id: req.params.id,
      studentId: req.user._id,
    });

    if (!registration) {
      return res.status(404).json({ success: false, message: 'Registration record not found.' });
    }

    if (registration.status === 'Cancelled' || registration.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Registration is already cancelled.' });
    }

    const event = await Event.findById(registration.eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Associated event not found.' });
    }

    if (new Date(event.startDateTime) < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel registration for an event that has already commenced.',
      });
    }

    const wasConfirmed = registration.status === 'Confirmed' || registration.status === 'confirmed';

    registration.status = 'Cancelled';
    registration.cancelledAt = new Date();
    await registration.save();

    if (wasConfirmed) {
      await Event.findByIdAndUpdate(registration.eventId, {
        $inc: { registeredCount: -1 },
      });
    }

    res.status(200).json({
      success: true,
      message: 'Registration successfully cancelled.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get Payment Submissions for Organizer / Admin Review
 */
export const getOrganizerPayments = async (req, res, next) => {
  try {
    const { eventId, paymentStatus } = req.query;
    let query = {};

    if (req.user.role === 'organizer') {
      const organizerEvents = await Event.find({ organizerId: req.user._id }).select('_id');
      const eventIds = organizerEvents.map((e) => e._id);
      query.eventId = { $in: eventIds };
    }

    if (eventId) {
      // If organizer, ensure event belongs to them
      if (req.user.role === 'organizer') {
        const ownsEvent = await Event.findOne({ _id: eventId, organizerId: req.user._id });
        if (!ownsEvent) {
          return res.status(403).json({
            success: false,
            message: 'You are not authorized to view payments for this event.',
          });
        }
      }
      query.eventId = eventId;
    }

    if (paymentStatus && paymentStatus !== 'all') {
      query.paymentStatus = paymentStatus;
    }

    const submissions = await Registration.find(query)
      .populate('studentId', 'name email collegeRegistrationNumber studentIdNumber department phone avatar')
      .populate('eventId', 'title fee venue startDateTime endDateTime')
      .populate('paymentVerifiedBy', 'name email')
      .sort({ paymentSubmittedAt: -1, createdAt: -1 });

    res.status(200).json({
      success: true,
      count: submissions.length,
      submissions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Review Payment Proof (Approve / Reject)
 * Restricted to Event Organizer or Admin
 */
export const reviewPayment = async (req, res, next) => {
  try {
    const { action, rejectionReason } = req.body;
    const { id } = req.params;

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Action must be "approve" or "reject".',
      });
    }

    const registration = await Registration.findById(id)
      .populate('eventId')
      .populate('studentId', 'name email');

    if (!registration) {
      return res.status(404).json({ success: false, message: 'Registration not found.' });
    }

    const event = registration.eventId;
    if (!event) {
      return res.status(404).json({ success: false, message: 'Associated event not found.' });
    }

    // Authorization check: must be event's organizer or admin
    const isAuthorized =
      event.organizerId.toString() === req.user._id.toString() || req.user.role === 'admin';

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to review payments for this event.',
      });
    }

    if (action === 'approve') {
      if (registration.paymentStatus === 'Verified') {
        return res.status(400).json({
          success: false,
          message: 'This payment has already been verified and approved.',
        });
      }

      // Check capacity and increment registeredCount atomically
      const updatedEvent = await Event.findOneAndUpdate(
        {
          _id: event._id,
          $expr: { $lt: ['$registeredCount', '$capacity'] },
        },
        { $inc: { registeredCount: 1 } },
        { new: true }
      );

      if (!updatedEvent) {
        return res.status(400).json({
          success: false,
          message: 'Cannot approve payment: Event has reached maximum capacity.',
        });
      }

      registration.paymentStatus = 'Verified';
      registration.status = 'Confirmed';
      registration.paymentVerifiedAt = new Date();
      registration.paymentVerifiedBy = req.user._id;
      registration.paymentRejectionReason = '';
      await registration.save();

      // Notify student
      await Notification.create({
        userId: registration.studentId._id,
        title: `Payment Verified: ${event.title}`,
        message: `Your payment of ₹${event.fee} has been verified and your registration is confirmed!`,
        type: 'approval',
        link: '/student/my-events',
      });

      return res.status(200).json({
        success: true,
        message: `Payment verified and registration confirmed for ${registration.studentId?.name}.`,
        registration,
      });
    } else if (action === 'reject') {
      const reason = (rejectionReason || '').trim() || 'Payment screenshot or transaction reference could not be verified.';

      const wasConfirmed =
        registration.status === 'Confirmed' || registration.status === 'confirmed';

      registration.paymentStatus = 'Rejected';
      registration.status = 'Pending Payment Verification';
      registration.paymentRejectionReason = reason;
      registration.paymentVerifiedAt = new Date();
      registration.paymentVerifiedBy = req.user._id;
      await registration.save();

      if (wasConfirmed) {
        await Event.findByIdAndUpdate(event._id, { $inc: { registeredCount: -1 } });
      }

      // Notify student with rejection reason
      await Notification.create({
        userId: registration.studentId._id,
        title: `Payment Update: ${event.title}`,
        message: `Your payment proof was rejected. Reason: ${reason}. You may re-upload your payment proof.`,
        type: 'rejection',
        link: '/student/my-events',
      });

      return res.status(200).json({
        success: true,
        message: `Payment rejected. Student has been notified.`,
        registration,
      });
    }
  } catch (error) {
    next(error);
  }
};

/**
 * Get Event Attendees (Organizer / Admin)
 * Returns all registrations with attendance and payment status.
 */
export const getEventAttendees = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (event.organizerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this event attendee list.',
      });
    }

    const registrations = await Registration.find({ eventId })
      .populate('studentId', 'name email department college collegeRegistrationNumber studentIdNumber phone avatar')
      .populate('paymentVerifiedBy', 'name email')
      .sort({ registeredAt: 1, createdAt: 1 });

    const attendances = await Attendance.find({ eventId }).populate('markedBy', 'name email');
    const attendanceMap = new Map();
    attendances.forEach((a) => {
      attendanceMap.set(a.registrationId.toString(), a);
      if (a.studentId) {
        attendanceMap.set(a.studentId.toString(), a);
      }
    });

    const attendees = registrations.map((reg) => {
      const att = attendanceMap.get(reg._id.toString()) || attendanceMap.get(reg.studentId?._id?.toString());
      return {
        registrationId: reg._id,
        student: reg.studentId,
        fee: reg.fee,
        status: reg.status,
        paymentStatus: reg.paymentStatus,
        transactionId: reg.transactionId,
        paymentScreenshotUrl: reg.paymentScreenshotUrl,
        paymentRejectionReason: reg.paymentRejectionReason,
        registeredAt: reg.registeredAt || reg.createdAt,
        hasAttended: Boolean(att),
        attendedAt: att?.attendedAt || null,
        markedBy: att?.markedBy || null,
      };
    });

    res.status(200).json({
      success: true,
      event: {
        id: event._id,
        title: event.title,
        fee: event.fee,
        capacity: event.capacity,
        registeredCount: event.registeredCount,
        attendedCount: attendances.length,
      },
      count: attendees.length,
      attendees,
    });
  } catch (error) {
    next(error);
  }
};
