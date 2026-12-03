const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');

/**
 * Extract and verify JWT Bearer token, attaching req.user.
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication required. Please log in.' });
    }

    const token = authHeader.slice(7).trim();
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'User account no longer exists.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: 'Your account has been suspended. Contact an administrator.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired session token.' });
  }
}

/**
 * Attach req.user if a valid Bearer token is provided; otherwise continue anonymously.
 */
async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next();
    }
    const token = authHeader.slice(7).trim();
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (user && user.isActive) {
      req.user = user;
    }
  } catch (_) {
    // Ignore invalid optional tokens
  }
  next();
}

/**
 * Restrict route access to specific user roles.
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied: insufficient permissions.' });
    }
    next();
  };
}

/**
 * Resolve courseId from req.params.courseId or req.params.id and verify
 * that the user is admin, the course instructor, or an enrolled student.
 */
async function requireCourseAccess(req, res, next) {
  try {
    const courseId = req.params.courseId || req.params.id;
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found.' });
    }

    req.course = course;

    if (req.user.role === 'admin' || course.instructor.equals(req.user._id)) {
      return next();
    }

    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: course._id,
    });

    if (!enrollment) {
      return res.status(403).json({
        message: 'You must be enrolled in this course to access its materials.',
      });
    }

    req.enrollment = enrollment;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Verify that the caller is either an admin or the instructor who owns the course.
 */
async function requireCourseOwnerOrAdmin(req, res, next) {
  try {
    const courseId = req.params.courseId || req.params.id;
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found.' });
    }

    if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) {
      return res.status(403).json({
        message: 'Only the course instructor or an administrator can perform this action.',
      });
    }

    req.course = course;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  authenticate,
  optionalAuth,
  authorize,
  requireCourseAccess,
  requireCourseOwnerOrAdmin,
};
