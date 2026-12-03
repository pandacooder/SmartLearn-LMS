const Announcement = require('../models/Announcement');
const Course = require('../models/Course');

exports.getAnnouncements = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role !== 'admin') {
      filter.isActive = true;
      filter.targetRole = { $in: ['all', req.user.role] };
    }

    const announcements = await Announcement.find(filter)
      .populate('author', 'name role')
      .populate('course', 'title')
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    res.json({ announcements });
  } catch (err) {
    next(err);
  }
};

exports.createAnnouncement = async (req, res, next) => {
  try {
    const { title, content, targetRole = 'all', priority = 'normal', course = null } = req.body;

    if (req.user.role === 'instructor' && course) {
      const targetCourse = await Course.findById(course);
      if (!targetCourse || !targetCourse.instructor.equals(req.user._id)) {
        return res.status(403).json({ message: 'You can only post announcements for your own courses.' });
      }
    }

    const announcement = await Announcement.create({
      title,
      content,
      author: req.user._id,
      targetRole: ['all', 'student', 'instructor'].includes(targetRole) ? targetRole : 'all',
      priority: ['normal', 'important', 'urgent'].includes(priority) ? priority : 'normal',
      course: course || null,
    });

    const populated = await Announcement.findById(announcement._id)
      .populate('author', 'name role')
      .populate('course', 'title');

    res.status(201).json({ announcement: populated, message: 'Announcement published.' });
  } catch (err) {
    next(err);
  }
};

exports.updateAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found.' });
    }

    if (req.user.role !== 'admin' && !announcement.author.equals(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to edit this announcement.' });
    }

    const { title, content, targetRole, priority, isActive } = req.body;
    if (title !== undefined) announcement.title = title;
    if (content !== undefined) announcement.content = content;
    if (targetRole !== undefined) announcement.targetRole = targetRole;
    if (priority !== undefined) announcement.priority = priority;
    if (typeof isActive === 'boolean') announcement.isActive = isActive;

    await announcement.save();
    res.json({ announcement, message: 'Announcement updated.' });
  } catch (err) {
    next(err);
  }
};

exports.deleteAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found.' });
    }

    if (req.user.role !== 'admin' && !announcement.author.equals(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to delete this announcement.' });
    }

    await Announcement.findByIdAndDelete(announcement._id);
    res.json({ message: 'Announcement deleted.' });
  } catch (err) {
    next(err);
  }
};
