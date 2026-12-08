import { Feedback } from '../models/Feedback.js';
import { Attendance } from '../models/Attendance.js';
import { Event } from '../models/Event.js';

export const submitFeedback = async (req, res, next) => {
  try {
    const { eventId, rating, comment } = req.body;
    const studentId = req.user._id;

    if (!eventId || !rating || !comment) {
      return res.status(400).json({
        success: false,
        message: 'Please provide eventId, rating (1-5), and feedback comment.',
      });
    }

    const numRating = Number(rating);
    if (isNaN(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be a whole number between 1 and 5.',
      });
    }

    // Verify event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    // CRITICAL ENFORCEMENT: Verified Attendance Check
    // Students can submit feedback ONLY after their attendance is officially verified by the organizer
    const attendanceRecord = await Attendance.findOne({ eventId, studentId });
    if (!attendanceRecord) {
      return res.status(403).json({
        success: false,
        message: 'Feedback is restricted to verified attendees. Your attendance has not been recorded for this event.',
      });
    }

    // Check if feedback already submitted
    const existingFeedback = await Feedback.findOne({ eventId, studentId });
    if (existingFeedback) {
      return res.status(409).json({
        success: false,
        message: 'You have already submitted feedback for this event.',
      });
    }

    const feedback = await Feedback.create({
      eventId,
      studentId,
      rating: numRating,
      comment: comment.trim(),
    });

    res.status(201).json({
      success: true,
      message: 'Thank you for your feedback! Your review helps organizers improve future events.',
      feedback,
    });
  } catch (error) {
    next(error);
  }
};

export const getEventFeedback = async (req, res, next) => {
  try {
    const { eventId } = req.params;

    const [feedbacks, stats] = await Promise.all([
      Feedback.find({ eventId })
        .populate('studentId', 'name department college avatar')
        .sort({ createdAt: -1 }),
      Feedback.aggregate([
        { $match: { eventId: new (await import('mongoose')).default.Types.ObjectId(eventId) } },
        {
          $group: {
            _id: '$eventId',
            averageRating: { $avg: '$rating' },
            totalReviews: { $sum: 1 },
          },
        },
      ]),
    ]);

    const averageRating = stats.length > 0 ? Number(stats[0].averageRating.toFixed(1)) : 0;
    const totalReviews = stats.length > 0 ? stats[0].totalReviews : 0;

    res.status(200).json({
      success: true,
      averageRating,
      totalReviews,
      feedbacks,
    });
  } catch (error) {
    next(error);
  }
};
