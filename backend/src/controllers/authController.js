const jwt = require('jsonwebtoken');
const User = require('../models/User');

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    headline: user.headline,
    bio: user.bio,
    isActive: user.isActive,
    preferences: user.preferences,
    createdAt: user.createdAt,
  };
}

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const allowedRole = role === 'instructor' ? 'instructor' : 'student';

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: allowedRole,
    });

    const token = signToken(user);
    res.status(201).json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: 'Your account has been suspended. Please contact an administrator.',
      });
    }

    const token = signToken(user);
    res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, headline, bio } = req.body;
    const updates = {};

    if (typeof name === 'string' && name.trim()) updates.name = name.trim();
    if (typeof headline === 'string') updates.headline = headline.trim();
    if (typeof bio === 'string') updates.bio = bio.trim();
    if (req.file) {
      updates.avatar = `/uploads/avatars/${req.file.filename}`;
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    res.json({ user: sanitizeUser(user), message: 'Profile updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    if (!(await user.comparePassword(currentPassword))) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const { theme, notifications } = req.body;
    const user = await User.findById(req.user._id);

    if (theme && ['light', 'dark'].includes(theme)) {
      user.preferences.theme = theme;
    }
    if (notifications && typeof notifications === 'object') {
      if (typeof notifications.assignments === 'boolean') {
        user.preferences.notifications.assignments = notifications.assignments;
      }
      if (typeof notifications.announcements === 'boolean') {
        user.preferences.notifications.announcements = notifications.announcements;
      }
      if (typeof notifications.courseUpdates === 'boolean') {
        user.preferences.notifications.courseUpdates = notifications.courseUpdates;
      }
    }

    await user.save();
    res.json({ user: sanitizeUser(user), message: 'Settings saved.' });
  } catch (err) {
    next(err);
  }
};
