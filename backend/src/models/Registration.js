import mongoose from 'mongoose';

const registrationSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event ID is required'],
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student ID is required'],
      index: true,
    },
    status: {
      type: String,
      enum: ['Confirmed', 'Pending Payment Verification', 'Cancelled', 'confirmed', 'cancelled'],
      default: 'Confirmed',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['Not Required', 'Pending Verification', 'Verified', 'Rejected'],
      default: 'Not Required',
      index: true,
    },
    fee: {
      type: Number,
      default: 0,
      min: 0,
    },
    transactionId: {
      type: String,
      trim: true,
      default: '',
    },
    paymentScreenshotUrl: {
      type: String,
      default: '',
    },
    paymentScreenshotPublicId: {
      type: String,
      default: '',
    },
    paymentSubmittedAt: {
      type: Date,
    },
    paymentVerifiedAt: {
      type: Date,
    },
    paymentVerifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    paymentRejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    ticketId: {
      // Retained as optional field for backward-compatibility with historical records
      type: String,
    },
    registeredAt: {
      type: Date,
      default: Date.now,
    },
    cancelledAt: {
      type: Date,
    },
    cancellationReason: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate registration per student per event
registrationSchema.index({ eventId: 1, studentId: 1 }, { unique: true });
registrationSchema.index({ eventId: 1, paymentStatus: 1 });
registrationSchema.index({ studentId: 1, status: 1 });

export const Registration = mongoose.model('Registration', registrationSchema);

// Safely drop obsolete unique index on ticketId if it exists from previous versions
Registration.collection.dropIndex('ticketId_1').catch(() => {});
