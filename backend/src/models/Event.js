import mongoose from 'mongoose';

export const EVENT_CATEGORIES = [
  'Technical',
  'Cultural',
  'Sports',
  'Workshop',
  'Seminar',
  'Hackathon',
  'Conference',
  'Social & Club',
  'Other',
];

export const EVENT_STATUSES = [
  'draft',
  'pending',
  'approved',
  'rejected',
  'cancelled',
  'completed',
];

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: EVENT_CATEGORIES,
      default: 'Technical',
    },
    posterUrl: {
      type: String,
      required: [true, 'Poster image URL is required'],
    },
    posterPublicId: {
      type: String,
      default: '',
    },
    organizerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Organizer ID is required'],
      index: true,
    },
    startDateTime: {
      type: Date,
      required: [true, 'Start date and time is required'],
    },
    endDateTime: {
      type: Date,
      required: [true, 'End date and time is required'],
      validate: {
        validator: function (value) {
          return this.startDateTime ? value > this.startDateTime : true;
        },
        message: 'End date & time must be after the start date & time',
      },
    },
    venue: {
      type: String,
      required: [true, 'Venue location is required'],
      trim: true,
      maxlength: [200, 'Venue cannot exceed 200 characters'],
    },
    capacity: {
      type: Number,
      required: [true, 'Event capacity is required'],
      min: [1, 'Capacity must be at least 1 attendee'],
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: [0, 'Registered count cannot be negative'],
    },
    fee: {
      type: Number,
      default: 0,
      min: [0, 'Event fee cannot be negative'],
    },
    paymentQrUrl: {
      type: String,
      default: '',
    },
    paymentQrPublicId: {
      type: String,
      default: '',
    },
    upiId: {
      type: String,
      trim: true,
      default: '',
    },
    registrationDeadline: {
      type: Date,
      required: [true, 'Registration deadline is required'],
      validate: {
        validator: function (value) {
          return this.startDateTime ? value <= this.startDateTime : true;
        },
        message: 'Registration deadline must be on or before the event start time',
      },
    },
    instructions: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: EVENT_STATUSES,
      default: 'draft',
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    approvedAt: {
      type: Date,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for remaining seats
eventSchema.virtual('seatsRemaining').get(function () {
  return Math.max(0, this.capacity - (this.registeredCount || 0));
});

// Virtual for isPaid
eventSchema.virtual('isPaid').get(function () {
  return (this.fee || 0) > 0;
});

// Virtual for isRegistrationOpen
eventSchema.virtual('isRegistrationOpen').get(function () {
  const now = new Date();
  return (
    this.status === 'approved' &&
    now <= new Date(this.registrationDeadline) &&
    this.registeredCount < this.capacity
  );
});

// Compound indexes for searching, discovery and listing
eventSchema.index({ status: 1, startDateTime: 1 });
eventSchema.index({ category: 1, status: 1 });
eventSchema.index({ organizerId: 1, status: 1 });
eventSchema.index({ title: 'text', description: 'text', venue: 'text' });

export const Event = mongoose.model('Event', eventSchema);
