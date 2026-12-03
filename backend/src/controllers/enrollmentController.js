const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const Certificate = require('../models/Certificate');
const { recalculateEnrollmentProgress, todayDateString } = require('../utils/progressHelper');

exports.enrollInCourse = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found.' });
    }
    if (!course.isPublished && req.user.role === 'student') {
      return res.status(400).json({ message: 'This course is not currently open for enrollment.' });
    }

    let enrollment = await Enrollment.findOne({ student: req.user._id, course: courseId });
    if (enrollment) {
      return res.json({ enrollment, message: 'Already enrolled in this course.' });
    }

    const firstLesson = await Lesson.findOne({ course: courseId }).sort({ order: 1 });

    enrollment = await Enrollment.create({
      student: req.user._id,
      course: courseId,
      lastAccessedLesson: firstLesson ? firstLesson._id : null,
      lastAccessedAt: new Date(),
      activityLog: [{ date: todayDateString(), minutesSpent: 5, action: 'enrolled' }],
    });

    await Course.findByIdAndUpdate(courseId, { $inc: { enrollmentCount: 1 } });

    res.status(201).json({ enrollment, message: 'Successfully enrolled in course!' });
  } catch (err) {
    next(err);
  }
};

exports.getMyEnrollments = async (req, res, next) => {
  try {
    const enrollments = await Enrollment.find({ student: req.user._id })
      .populate({
        path: 'course',
        populate: [
          { path: 'instructor', select: 'name avatar headline' },
          { path: 'category', select: 'name color icon' },
        ],
      })
      .populate('lastAccessedLesson', 'title order')
      .sort({ lastAccessedAt: -1 })
      .lean();

    const validEnrollments = enrollments.filter((e) => e.course);
    const courseIds = validEnrollments.map((e) => e.course._id);

    const [lessonCounts, certificates] = await Promise.all([
      Lesson.aggregate([
        { $match: { course: { $in: courseIds } } },
        { $group: { _id: '$course', count: { $sum: 1 } } },
      ]),
      Certificate.find({ student: req.user._id, course: { $in: courseIds } }).lean(),
    ]);

    const lMap = new Map(lessonCounts.map((l) => [l._id.toString(), l.count]));
    const cMap = new Map(certificates.map((c) => [c.course.toString(), c]));

    const enriched = validEnrollments.map((en) => ({
      ...en,
      totalLessons: lMap.get(en.course._id.toString()) || 0,
      completedCount: en.completedLessons?.length || 0,
      certificate: cMap.get(en.course._id.toString()) || null,
    }));

    res.json({ enrollments: enriched });
  } catch (err) {
    next(err);
  }
};

exports.getCourseEnrollments = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const enrollments = await Enrollment.find({ course: courseId })
      .populate('student', 'name email avatar')
      .sort({ updatedAt: -1 })
      .lean();

    res.json({ enrollments });
  } catch (err) {
    next(err);
  }
};

exports.getAllEnrollments = async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    const enrollments = await Enrollment.find()
      .populate('student', 'name email avatar')
      .populate({
        path: 'course',
        select: 'title difficulty category',
        populate: { path: 'category', select: 'name' },
      })
      .sort({ lastAccessedAt: -1 })
      .lean();

    let filtered = enrollments.filter((e) => e.student && e.course);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (e) =>
          e.student.name.toLowerCase().includes(q) ||
          e.student.email.toLowerCase().includes(q) ||
          e.course.title.toLowerCase().includes(q)
      );
    }

    res.json({ enrollments: filtered });
  } catch (err) {
    next(err);
  }
};

exports.toggleLessonCompletion = async (req, res, next) => {
  try {
    const { courseId, lessonId } = req.params;
    const { completed = true } = req.body;

    const lesson = await Lesson.findOne({ _id: lessonId, course: courseId });
    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found in this course.' });
    }

    const enrollment = await Enrollment.findOne({ student: req.user._id, course: courseId });
    if (!enrollment) {
      return res.status(403).json({ message: 'You are not enrolled in this course.' });
    }

    const alreadyCompleted = enrollment.completedLessons.some(
      (id) => id.toString() === lessonId
    );

    if (completed && !alreadyCompleted) {
      enrollment.completedLessons.push(lessonId);
    } else if (!completed && alreadyCompleted) {
      enrollment.completedLessons = enrollment.completedLessons.filter(
        (id) => id.toString() !== lessonId
      );
    }

    enrollment.lastAccessedLesson = lessonId;
    enrollment.lastAccessedAt = new Date();
    await enrollment.save();

    const activityEntry = completed
      ? {
          date: todayDateString(),
          minutesSpent: lesson.durationMinutes || 10,
          action: 'lesson_completed',
        }
      : null;

    const result = await recalculateEnrollmentProgress(req.user._id, courseId, activityEntry);

    res.json({
      enrollment: result.enrollment,
      certificate: result.certificate,
      message: completed
        ? 'Lesson marked as completed!'
        : 'Lesson marked as incomplete.',
    });
  } catch (err) {
    next(err);
  }
};

exports.recordLessonAccess = async (req, res, next) => {
  try {
    const { courseId, lessonId } = req.params;
    const enrollment = await Enrollment.findOne({ student: req.user._id, course: courseId });
    if (!enrollment) {
      return res.status(403).json({ message: 'Not enrolled in this course.' });
    }

    enrollment.lastAccessedLesson = lessonId;
    enrollment.lastAccessedAt = new Date();
    await enrollment.save();

    res.json({ enrollment });
  } catch (err) {
    next(err);
  }
};
