const User = require('../models/User');
const Enrollment = require('../models/Enrollment');

exports.getUsers = async (req, res, next) => {
  try {
    const { search = '', role = '' } = req.query;
    const filter = {};
    if (role && ['student', 'instructor', 'admin'].includes(role)) {
      filter.role = role;
    }
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const users = await User.find(filter).sort({ createdAt: -1 }).lean();

    // Attach enrollment count for students
    const enrollCounts = await Enrollment.aggregate([
      { $group: { _id: '$student', count: { $sum: 1 } } },
    ]);
    const enrollMap = new Map(enrollCounts.map((e) => [e._id.toString(), e.count]));

    const enriched = users.map((u) => ({
      ...u,
      enrolledCount: enrollMap.get(u._id.toString()) || 0,
    }));

    res.json({ users: enriched });
  } catch (err) {
    next(err);
  }
};

exports.createUser = async (req, res, next) => {
  try {
    const { name, email, password, role = 'student', headline = '', bio = '' } = req.body;
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'A user with this email already exists.' });
    }

    const user = await User.create({ name, email, password, role, headline, bio });
    const safeUser = user.toObject();
    delete safeUser.password;

    res.status(201).json({ user: safeUser, message: 'User created successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, role, isActive, headline } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (user._id.equals(req.user._id) && isActive === false) {
      return res.status(400).json({ message: 'You cannot suspend your own account.' });
    }

    if (typeof name === 'string' && name.trim()) user.name = name.trim();
    if (role && ['student', 'instructor', 'admin'].includes(role)) user.role = role;
    if (typeof isActive === 'boolean') user.isActive = isActive;
    if (typeof headline === 'string') user.headline = headline.trim();

    await user.save();
    const safeUser = user.toObject();
    delete safeUser.password;

    res.json({ user: safeUser, message: 'User updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (req.user._id.equals(id)) {
      return res.status(400).json({ message: 'You cannot delete your own administrator account.' });
    }

    const user = await User.findByIdAndDelete(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    await Enrollment.deleteMany({ student: id });
    res.json({ message: 'User deleted successfully.' });
  } catch (err) {
    next(err);
  }
};
