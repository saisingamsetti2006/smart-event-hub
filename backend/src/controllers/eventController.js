import { Event, EVENT_CATEGORIES } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { Notification } from '../models/Notification.js';
import { uploadPosterImage, uploadPaymentQrImage, deletePosterImage } from '../config/cloudinary.js';

export const getPublicEvents = async (req, res, next) => {
  try {
    const { search, category, timeFilter, page = 1, limit = 9, sort = 'upcoming' } = req.query;

    const query = { status: { $in: ['approved', 'completed'] } };

    // Category filter
    if (category && category !== 'All') {
      query.category = category;
    }

    // Search filter across title, description, and venue
    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { venue: searchRegex },
      ];
    }

    // Time filter
    const now = new Date();
    if (timeFilter === 'upcoming') {
      query.startDateTime = { $gte: now };
    } else if (timeFilter === 'today') {
      const startOfDay = new Date(now.setHours(0, 0, 0, 0));
      const endOfDay = new Date(now.setHours(23, 59, 59, 999));
      query.startDateTime = { $gte: startOfDay, $lte: endOfDay };
    } else if (timeFilter === 'past') {
      query.endDateTime = { $lt: new Date() };
    }

    // Sort order
    let sortOptions = { startDateTime: 1 };
    if (sort === 'popular') {
      sortOptions = { registeredCount: -1 };
    } else if (sort === 'newest') {
      sortOptions = { createdAt: -1 };
    } else if (sort === 'upcoming') {
      sortOptions = { startDateTime: 1 };
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 9;
    const skip = (pageNum - 1) * limitNum;

    const [events, total] = await Promise.all([
      Event.find(query)
        .populate('organizerId', 'name email department college avatar')
        .sort(sortOptions)
        .skip(skip)
        .limit(limitNum)
        .lean({ virtuals: true }),
      Event.countDocuments(query),
    ]);

    // Compute live registration counts from Registration collection to prevent desync
    const eventIds = events.map((e) => e._id);
    const regCounts = await Registration.aggregate([
      {
        $match: {
          eventId: { $in: eventIds },
          status: { $in: ['Confirmed', 'confirmed', 'Pending Payment Verification'] },
        },
      },
      {
        $group: {
          _id: '$eventId',
          count: { $sum: 1 },
        },
      },
    ]);

    const regCountMap = new Map();
    regCounts.forEach((r) => regCountMap.set(r._id.toString(), r.count));

    const enrichedEvents = events.map((evt) => {
      const activeCount = regCountMap.has(evt._id.toString())
        ? regCountMap.get(evt._id.toString())
        : (evt.registeredCount || 0);
      return {
        ...evt,
        registeredCount: activeCount,
        seatsRemaining: Math.max(0, evt.capacity - activeCount),
      };
    });

    res.status(200).json({
      success: true,
      count: enrichedEvents.length,
      total,
      totalPages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      events: enrichedEvents,
    });
  } catch (error) {
    next(error);
  }
};

export const getEventById = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).populate(
      'organizerId',
      'name email department college phone avatar'
    );

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.',
      });
    }

    // If event is not approved or completed, only the owner organizer or an admin can view it
    if (!['approved', 'completed'].includes(event.status)) {
      const isOwner = req.user && req.user._id.toString() === event.organizerId._id.toString();
      const isAdmin = req.user && req.user.role === 'admin';

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          success: false,
          message: 'This event is not currently published.',
        });
      }
    }

    // Live count of active registrations from Registration collection
    const actualRegisteredCount = await Registration.countDocuments({
      eventId: event._id,
      status: { $in: ['Confirmed', 'confirmed', 'Pending Payment Verification'] },
    });

    // Check if the requesting student has an existing registration record
    let userRegistration = null;
    if (req.user && req.user.role === 'student') {
      userRegistration = await Registration.findOne({
        eventId: event._id,
        studentId: req.user._id,
        status: { $nin: ['Cancelled', 'cancelled'] },
      });
    }

    const eventObj = event.toObject({ virtuals: true });
    eventObj.registeredCount = actualRegisteredCount;
    eventObj.seatsRemaining = Math.max(0, event.capacity - actualRegisteredCount);

    // Sync registeredCount on the event document if desynced
    if (event.registeredCount !== actualRegisteredCount) {
      Event.updateOne({ _id: event._id }, { $set: { registeredCount: actualRegisteredCount } }).exec();
    }

    res.status(200).json({
      success: true,
      event: eventObj,
      userRegistration,
    });
  } catch (error) {
    next(error);
  }
};

export const createEvent = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      startDateTime,
      endDateTime,
      venue,
      capacity,
      fee,
      upiId,
      registrationDeadline,
      instructions,
      submitNow,
    } = req.body;

    if (!title || !description || !startDateTime || !endDateTime || !venue || !capacity || !registrationDeadline) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required event fields.',
      });
    }

    if (new Date(endDateTime) <= new Date(startDateTime)) {
      return res.status(400).json({
        success: false,
        message: 'End date and time must be after the start date and time.',
      });
    }

    const eventFee = Math.max(0, Number(fee) || 0);

    let posterUrl = '';
    let posterPublicId = '';
    let paymentQrUrl = '';
    let paymentQrPublicId = '';

    // Handle uploaded files (supports req.files or req.file)
    if (req.files) {
      if (req.files.poster && req.files.poster[0]) {
        const uploadRes = await uploadPosterImage(req.files.poster[0]);
        posterUrl = uploadRes.url;
        posterPublicId = uploadRes.publicId;
      }
      if (req.files.paymentQr && req.files.paymentQr[0]) {
        const qrRes = await uploadPaymentQrImage(req.files.paymentQr[0]);
        paymentQrUrl = qrRes.url;
        paymentQrPublicId = qrRes.publicId;
      }
    } else if (req.file) {
      const uploadRes = await uploadPosterImage(req.file);
      posterUrl = uploadRes.url;
      posterPublicId = uploadRes.publicId;
    }

    // Fallbacks from body URLs if provided
    if (!posterUrl && req.body.posterUrl) {
      posterUrl = req.body.posterUrl;
    }
    if (!paymentQrUrl && req.body.paymentQrUrl) {
      paymentQrUrl = req.body.paymentQrUrl;
    }

    // Default poster if none provided
    if (!posterUrl) {
      posterUrl = 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&auto=format&fit=crop&q=80';
    }

    const isSubmitting = submitNow === 'true' || submitNow === true;

    // Requirement: Paid events REQUIRE a UPI payment QR image before submission for approval
    if (eventFee > 0 && isSubmitting && !paymentQrUrl) {
      return res.status(400).json({
        success: false,
        message: 'Paid events require a UPI payment QR image before submitting for admin approval.',
      });
    }

    const initialStatus = isSubmitting ? 'pending' : 'draft';

    const event = await Event.create({
      title: title.trim(),
      description: description.trim(),
      category: category || 'Technical',
      posterUrl,
      posterPublicId,
      fee: eventFee,
      paymentQrUrl,
      paymentQrPublicId,
      upiId: upiId ? upiId.trim() : '',
      organizerId: req.user._id,
      startDateTime: new Date(startDateTime),
      endDateTime: new Date(endDateTime),
      venue: venue.trim(),
      capacity: Number(capacity),
      registrationDeadline: new Date(registrationDeadline),
      instructions: instructions ? instructions.trim() : '',
      status: initialStatus,
    });

    res.status(201).json({
      success: true,
      message:
        initialStatus === 'pending'
          ? 'Event submitted for SRKR administrator review!'
          : 'Event draft saved successfully.',
      event,
    });
  } catch (error) {
    next(error);
  }
};

export const updateEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    // Verify ownership
    if (event.organizerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to edit this event.',
      });
    }

    const {
      title,
      description,
      category,
      startDateTime,
      endDateTime,
      venue,
      capacity,
      fee,
      upiId,
      registrationDeadline,
      instructions,
      submitNow,
    } = req.body;

    // Check if critical details changed after event was already approved
    let requiresReapproval = false;
    if (event.status === 'approved') {
      const startChanged = startDateTime && new Date(startDateTime).getTime() !== new Date(event.startDateTime).getTime();
      const endChanged = endDateTime && new Date(endDateTime).getTime() !== new Date(event.endDateTime).getTime();
      const venueChanged = venue && venue.trim() !== event.venue;
      const capacityChanged = capacity !== undefined && Number(capacity) !== event.capacity;
      const feeChanged = fee !== undefined && Number(fee) !== event.fee;

      if (startChanged || endChanged || venueChanged || capacityChanged || feeChanged) {
        requiresReapproval = true;
      }
    }

    // Handle file replacements
    if (req.files) {
      if (req.files.poster && req.files.poster[0]) {
        if (event.posterPublicId) await deletePosterImage(event.posterPublicId);
        const uploadRes = await uploadPosterImage(req.files.poster[0]);
        event.posterUrl = uploadRes.url;
        event.posterPublicId = uploadRes.publicId;
      }
      if (req.files.paymentQr && req.files.paymentQr[0]) {
        if (event.paymentQrPublicId) await deletePosterImage(event.paymentQrPublicId);
        const qrRes = await uploadPaymentQrImage(req.files.paymentQr[0]);
        event.paymentQrUrl = qrRes.url;
        event.paymentQrPublicId = qrRes.publicId;
      }
    } else if (req.file) {
      if (event.posterPublicId) await deletePosterImage(event.posterPublicId);
      const uploadRes = await uploadPosterImage(req.file);
      event.posterUrl = uploadRes.url;
      event.posterPublicId = uploadRes.publicId;
    }

    if (req.body.posterUrl && req.body.posterUrl !== event.posterUrl) {
      event.posterUrl = req.body.posterUrl;
    }
    if (req.body.paymentQrUrl && req.body.paymentQrUrl !== event.paymentQrUrl) {
      event.paymentQrUrl = req.body.paymentQrUrl;
    }

    if (title) event.title = title.trim();
    if (description) event.description = description.trim();
    if (category) event.category = category;
    if (startDateTime) event.startDateTime = new Date(startDateTime);
    if (endDateTime) event.endDateTime = new Date(endDateTime);
    if (venue) event.venue = venue.trim();
    if (upiId !== undefined) event.upiId = upiId.trim();

    if (fee !== undefined) {
      event.fee = Math.max(0, Number(fee) || 0);
    }

    if (capacity !== undefined) {
      const capNum = Number(capacity);
      if (capNum < event.registeredCount) {
        return res.status(400).json({
          success: false,
          message: `Capacity cannot be set lower than the current registered attendee count (${event.registeredCount}).`,
        });
      }
      event.capacity = capNum;
    }

    if (registrationDeadline) event.registrationDeadline = new Date(registrationDeadline);
    if (instructions !== undefined) event.instructions = instructions.trim();

    // If paid and submitting, require payment QR
    const isSubmitting = submitNow === true || submitNow === 'true';
    if (event.fee > 0 && isSubmitting && !event.paymentQrUrl) {
      return res.status(400).json({
        success: false,
        message: 'Paid events require a UPI payment QR image before submitting for admin approval.',
      });
    }

    if (isSubmitting || requiresReapproval) {
      event.status = 'pending';
      event.rejectionReason = '';
    }

    await event.save();

    res.status(200).json({
      success: true,
      message: requiresReapproval
        ? 'Key event details were updated. The event has been reset to pending administrator re-approval.'
        : 'Event updated successfully.',
      event,
    });
  } catch (error) {
    next(error);
  }
};

export const submitForApproval = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (event.organizerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to manage this event.',
      });
    }

    if (event.status === 'approved') {
      return res.status(400).json({
        success: false,
        message: 'This event is already approved and published.',
      });
    }

    if (event.fee > 0 && !event.paymentQrUrl) {
      return res.status(400).json({
        success: false,
        message: 'A UPI payment QR image is required for paid events before submitting for approval.',
      });
    }

    event.status = 'pending';
    event.rejectionReason = '';
    await event.save();

    res.status(200).json({
      success: true,
      message: 'Event submitted for SRKR administrator review.',
      event,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (event.organizerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel this event.',
      });
    }

    event.status = 'cancelled';
    await event.save();

    // Notify registered students about cancellation
    const registrations = await Registration.find({
      eventId: event._id,
      status: { $in: ['Confirmed', 'Pending Payment Verification', 'confirmed'] },
    });

    const notificationPromises = registrations.map((reg) =>
      Notification.create({
        userId: reg.studentId,
        title: `Event Cancelled: ${event.title}`,
        message: `We regret to inform you that "${event.title}" has been cancelled by the organizer.`,
        type: 'warning',
        link: `/events/${event._id}`,
      })
    );
    await Promise.all(notificationPromises);

    res.status(200).json({
      success: true,
      message: 'Event has been cancelled and attendees have been notified.',
      event,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const isOwner = event.organizerId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this event.',
      });
    }

    if (isOwner && !isAdmin && ['approved', 'completed'].includes(event.status)) {
      return res.status(400).json({
        success: false,
        message: 'Published events cannot be deleted. Please cancel the event instead.',
      });
    }

    if (event.posterPublicId) {
      await deletePosterImage(event.posterPublicId);
    }
    if (event.paymentQrPublicId) {
      await deletePosterImage(event.paymentQrPublicId);
    }

    await event.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Event removed successfully.',
    });
  } catch (error) {
    next(error);
  }
};

export const getMyEventsOrganizer = async (req, res, next) => {
  try {
    const { status } = req.query;
    const query = { organizerId: req.user._id };

    if (status && status !== 'all') {
      query.status = status;
    }

    const events = await Event.find(query).sort({ createdAt: -1 });

    const stats = {
      total: await Event.countDocuments({ organizerId: req.user._id }),
      draft: await Event.countDocuments({ organizerId: req.user._id, status: 'draft' }),
      pending: await Event.countDocuments({ organizerId: req.user._id, status: 'pending' }),
      approved: await Event.countDocuments({ organizerId: req.user._id, status: 'approved' }),
      rejected: await Event.countDocuments({ organizerId: req.user._id, status: 'rejected' }),
      cancelled: await Event.countDocuments({ organizerId: req.user._id, status: 'cancelled' }),
    };

    res.status(200).json({
      success: true,
      stats,
      events,
    });
  } catch (error) {
    next(error);
  }
};
