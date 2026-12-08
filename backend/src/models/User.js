import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide full name'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Please provide an email address'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        'Please provide a valid email address',
      ],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    collegeRegistrationNumber: {
      type: String,
      trim: true,
      uppercase: true,
    },
    studentIdNumber: {
      // Alias for backward compatibility
      type: String,
      trim: true,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    department: {
      type: String,
      trim: true,
      default: 'Computer Science & Engineering',
    },
    college: {
      type: String,
      trim: true,
      default: 'SRKR Engineering College',
    },
    role: {
      type: String,
      enum: ['student', 'organizer', 'admin'],
      default: 'student',
    },
    accountStatus: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
    },
    organizerVerificationStatus: {
      type: String,
      enum: ['none', 'pending', 'verified', 'rejected'],
      default: function () {
        return this.role === 'organizer' ? 'pending' : 'none';
      },
    },
    verificationNotes: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      default: '',
    },
    avatar: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Keep studentIdNumber and collegeRegistrationNumber synced
userSchema.pre('save', async function (next) {
  if (this.collegeRegistrationNumber && !this.studentIdNumber) {
    this.studentIdNumber = this.collegeRegistrationNumber;
  } else if (this.studentIdNumber && !this.collegeRegistrationNumber) {
    this.collegeRegistrationNumber = this.studentIdNumber;
  }

  if (!this.isModified('passwordHash')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.passwordHash);
};

// Transform to remove sensitive information on JSON serialization
userSchema.methods.toJSON = function () {
  const user = this.toObject();
  delete user.passwordHash;
  return user;
};

// Explicit indexes
userSchema.index({ role: 1 });
userSchema.index({ accountStatus: 1 });
userSchema.index({ organizerVerificationStatus: 1 });
userSchema.index({ collegeRegistrationNumber: 1 }, { unique: true, sparse: true });

export const User = mongoose.model('User', userSchema);
