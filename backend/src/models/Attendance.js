import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema(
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
    registrationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Registration',
      required: [true, 'Registration ID is required'],
      unique: true,
      index: true,
    },
    ticketId: {
      type: String,
      default: '',
    },
    attendedAt: {
      type: Date,
      default: Date.now,
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    checkedInBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    notes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save to sync markedBy and checkedInBy
attendanceSchema.pre('save', function (next) {
  if (this.markedBy && !this.checkedInBy) {
    this.checkedInBy = this.markedBy;
  } else if (this.checkedInBy && !this.markedBy) {
    this.markedBy = this.checkedInBy;
  }
  next();
});

attendanceSchema.index({ eventId: 1, studentId: 1 }, { unique: true });

export const Attendance = mongoose.model('Attendance', attendanceSchema);
