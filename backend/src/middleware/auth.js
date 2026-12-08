import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

export const protect = async (req, res, next) => {
  try {
    let token = req.cookies?.token;

    // Support Bearer token header for testing or third-party requests
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in to continue.',
      });
    }

    const secret = process.env.JWT_SECRET || 'smart_event_hub_fallback_secret_key';
    const decoded = jwt.verify(token, secret);

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'The user account associated with this token no longer exists.',
      });
    }

    if (user.accountStatus === 'suspended') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended by an administrator. Please contact support.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session has expired or is invalid. Please log in again.',
      });
    }
    next(error);
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Access restricted to [${roles.join(', ')}] roles. Your role is ${req.user.role}.`,
      });
    }

    next();
  };
};

export const requireVerifiedOrganizer = (req, res, next) => {
  if (req.user.role === 'admin') {
    return next(); // Admins bypass organizer verification check
  }

  if (req.user.role !== 'organizer') {
    return res.status(403).json({
      success: false,
      message: 'Access restricted to organizers only.',
    });
  }

  if (req.user.organizerVerificationStatus !== 'verified') {
    return res.status(403).json({
      success: false,
      message: 'Your organizer account is pending administrator verification. Once verified, you will be able to create and manage events.',
    });
  }

  next();
};
