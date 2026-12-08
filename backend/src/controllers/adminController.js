import { User } from '../models/User.js';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { Attendance } from '../models/Attendance.js';
import { Notification } from '../models/Notification.js';
import { deletePosterImage } from '../config/cloudinary.js';

export const getAdminDashboardStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalStudents,
      totalOrganizers,
      pendingOrganizers,
      totalEvents,
      pendingEvents,
      approvedEvents,
      rejectedEvents,
      totalRegistrations,
      totalAttendances,
      recentUsers,
      recentPendingEvents,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'organizer' }),
      User.countDocuments({ role: 'organizer', organizerVerificationStatus: 'pending' }),
      Event.countDocuments(),
      Event.countDocuments({ status: 'pending' }),
      Event.countDocuments({ status: 'approved' }),
      Event.countDocuments({ status: 'rejected' }),
      Registration.countDocuments({ status: 'confirmed' }),
      Attendance.countDocuments(),
      User.find().sort({ createdAt: -1 }).limit(5).select('-passwordHash'),
      Event.find({ status: 'pending' })
        .populate('organizerId', 'name email department college')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    // Aggregate category distribution
    const categoryStats = await Event.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalStudents,
        totalOrganizers,
        pendingOrganizers,
        totalEvents,
        pendingEvents,
        approvedEvents,
        rejectedEvents,
        totalRegistrations,
        totalAttendances,
        categoryStats,
      },
      recentUsers,
      recentPendingEvents,
    });
  } catch (error) {
    next(error);
  }
};

export const getPendingEvents = async (req, res, next) => {
  try {
    const events = await Event.find({ status: 'pending' })
      .populate('organizerId', 'name email department college phone avatar')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    next(error);
  }
};

export const reviewEvent = async (req, res, next) => {
  try {
    const { action, rejectionReason } = req.body;
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (action === 'approve') {
      event.status = 'approved';
      event.rejectionReason = '';
      event.approvedAt = new Date();
      event.approvedBy = req.user._id;

      await event.save();

      // Notify organizer
      await Notification.create({
        userId: event.organizerId,
        title: 'Event Approved!',
        message: `Your event submission "${event.title}" has been approved and is now publicly visible.`,
        type: 'approval',
        link: `/events/${event._id}`,
      });

      return res.status(200).json({
        success: true,
        message: 'Event has been successfully approved and published.',
        event,
      });
    } else if (action === 'reject') {
      if (!rejectionReason || rejectionReason.trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: 'A mandatory rejection reason must be provided to the organizer.',
        });
      }

      event.status = 'rejected';
      event.rejectionReason = rejectionReason.trim();
      await event.save();

      // Notify organizer
      await Notification.create({
        userId: event.organizerId,
        title: 'Event Submission Needs Changes',
        message: `Your event "${event.title}" was not approved. Reason: ${rejectionReason}`,
        type: 'rejection',
        link: `/organizer/events`,
      });

      return res.status(200).json({
        success: true,
        message: 'Event submission rejected with reason provided to organizer.',
        event,
      });
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid action. Action must be "approve" or "reject".',
      });
    }
  } catch (error) {
    next(error);
  }
};

export const getAllUsers = async (req, res, next) => {
  try {
    const { role, status, verification, search, page = 1, limit = 15 } = req.query;
    const query = {};

    if (role && role !== 'all') query.role = role;
    if (status && status !== 'all') query.accountStatus = status;
    if (verification && verification !== 'all') query.organizerVerificationStatus = verification;

    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [{ name: searchRegex }, { email: searchRegex }, { department: searchRegex }];
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 15;
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum).select('-passwordHash'),
      User.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      users,
      total,
      totalPages: Math.ceil(total / limitNum),
      currentPage: pageNum,
    });
  } catch (error) {
    next(error);
  }
};

export const updateUserAccountStatus = async (req, res, next) => {
  try {
    const { accountStatus } = req.body;
    if (!['active', 'suspended'].includes(accountStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid account status. Allowed values: active, suspended',
      });
    }

    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Administrators cannot suspend their own account.',
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    user.accountStatus = accountStatus;
    await user.save();

    await Notification.create({
      userId: user._id,
      title: `Account Status Update`,
      message: `Your account status has been changed to: ${accountStatus}.`,
      type: accountStatus === 'active' ? 'success' : 'warning',
    });

    res.status(200).json({
      success: true,
      message: `Account status updated to ${accountStatus}.`,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

export const reviewOrganizerVerification = async (req, res, next) => {
  try {
    const { status, notes } = req.body;
    if (!['verified', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be either "verified" or "rejected".',
      });
    }

    const user = await User.findById(req.params.id);
    if (!user || user.role !== 'organizer') {
      return res.status(404).json({
        success: false,
        message: 'Organizer account not found.',
      });
    }

    user.organizerVerificationStatus = status;
    if (notes) user.verificationNotes = notes;
    await user.save();

    await Notification.create({
      userId: user._id,
      title: status === 'verified' ? 'Organizer Account Verified!' : 'Organizer Verification Update',
      message:
        status === 'verified'
          ? 'Congratulations! Your organizer credentials have been verified by the administrator. You can now create and manage college events.'
          : `Your organizer verification request was not approved. ${notes || ''}`,
      type: status === 'verified' ? 'approval' : 'warning',
    });

    res.status(200).json({
      success: true,
      message: `Organizer verification status set to ${status}.`,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

export const removeEventAdmin = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (event.posterPublicId) {
      await deletePosterImage(event.posterPublicId);
    }

    const organizerId = event.organizerId;
    const eventTitle = event.title;

    await event.deleteOne();

    await Notification.create({
      userId: organizerId,
      title: 'Event Removed by Administrator',
      message: `Your event "${eventTitle}" was removed by campus administration. Reason: ${
        reason || 'Violation of college event policies.'
      }`,
      type: 'rejection',
    });

    res.status(200).json({
      success: true,
      message: 'Event removed by administrator.',
    });
  } catch (error) {
    next(error);
  }
};
