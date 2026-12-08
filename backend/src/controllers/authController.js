import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';
import { generateToken, clearToken } from '../utils/token.js';

export const register = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      collegeRegistrationNumber,
      studentIdNumber,
      phone,
      department,
      college,
    } = req.body;

    const regNumber = (collegeRegistrationNumber || studentIdNumber || '').trim().toUpperCase();

    // 1. Mandatory 6 Fields Validation
    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Full Name is required.',
      });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Email Address is required.',
      });
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    if (!regNumber) {
      return res.status(400).json({
        success: false,
        message: 'College Registration Number is required.',
      });
    }

    if (!phone || !phone.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Phone Number is required.',
      });
    }

    // Phone format validation (digits, optional +, space, dash - 10 to 15 chars)
    const phoneClean = phone.trim().replace(/[\s-]/g, '');
    if (!/^\+?[0-9]{10,15}$/.test(phoneClean)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 10-digit phone number.',
      });
    }

    if (!department || !department.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Branch / Department is required.',
      });
    }

    // 2. Strict Security: Public signup MUST create Student accounts only
    // Users cannot grant themselves Admin or Organizer roles
    const assignedRole = 'student';

    // 3. Uniqueness checks
    const normalizedEmail = email.toLowerCase().trim();
    const existingEmail = await User.findOne({ email: normalizedEmail });
    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }

    const existingRegNumber = await User.findOne({
      $or: [
        { collegeRegistrationNumber: regNumber },
        { studentIdNumber: regNumber },
      ],
    });
    if (existingRegNumber) {
      return res.status(400).json({
        success: false,
        message: 'An account with this College Registration Number already exists.',
      });
    }

    // 4. Create User Record
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: password,
      role: assignedRole,
      collegeRegistrationNumber: regNumber,
      studentIdNumber: regNumber,
      phone: phone.trim(),
      department: department.trim(),
      college: college ? college.trim() : 'SRKR Engineering College',
      organizerVerificationStatus: 'none',
      accountStatus: 'active',
    });

    // 5. Welcome notification
    await Notification.create({
      userId: user._id,
      title: 'Welcome to SRKR Smart Event Hub!',
      message:
        'Your student account has been registered successfully. Explore verified campus hackathons, workshops, and fests.',
      type: 'info',
    });

    generateToken(user, res);

    res.status(201).json({
      success: true,
      message: 'Student account registered successfully.',
      user: user.toJSON(),
    });
  } catch (error) {
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue || {})[0];
      if (field === 'collegeRegistrationNumber') {
        return res.status(400).json({
          success: false,
          message: 'An account with this College Registration Number already exists.',
        });
      }
    }
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (user.accountStatus === 'suspended') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended by an administrator. Please contact SRKR campus administration.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    generateToken(user, res);

    res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const unreadCount = await Notification.countDocuments({
      userId: req.user._id,
      isRead: false,
    });

    res.status(200).json({
      success: true,
      user: {
        ...req.user.toJSON(),
        unreadNotificationsCount: unreadCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const { name, college, department, studentIdNumber, collegeRegistrationNumber, phone, bio, avatar } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name) user.name = name.trim();
    if (college) user.college = college.trim();
    if (department) user.department = department.trim();
    if (phone !== undefined) user.phone = phone.trim();
    if (bio !== undefined) user.bio = bio.trim();
    if (avatar) user.avatar = avatar;

    const newReg = collegeRegistrationNumber || studentIdNumber;
    if (newReg && newReg.trim() !== user.collegeRegistrationNumber) {
      // Check uniqueness
      const exists = await User.findOne({
        _id: { $ne: user._id },
        $or: [
          { collegeRegistrationNumber: newReg.trim().toUpperCase() },
          { studentIdNumber: newReg.trim().toUpperCase() },
        ],
      });
      if (exists) {
        return res.status(400).json({
          success: false,
          message: 'That College Registration Number is already linked to another account.',
        });
      }
      user.collegeRegistrationNumber = newReg.trim().toUpperCase();
      user.studentIdNumber = newReg.trim().toUpperCase();
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    clearToken(res);
    res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (error) {
    next(error);
  }
};
