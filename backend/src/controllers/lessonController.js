const Lesson = require('../models/Lesson');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { recalculateEnrollmentProgress } = require('../utils/progressHelper');

exports.getCourseLessons = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found.' });
    }

    let hasFullAccess = false;
    if (req.user) {
      if (req.user.role === 'admin' || course.instructor.equals(req.user._id)) {
        hasFullAccess = true;
      } else {
        const enrollment = await Enrollment.findOne({
          student: req.user._id,
          course: course._id,
        });
        if (enrollment) hasFullAccess = true;
      }
    }

    if (!hasFullAccess) {
      return res.status(403).json({
        message: 'Enroll in this course to access video lessons and study materials.',
      });
    }

    const lessons = await Lesson.find({ course: courseId }).sort({ order: 1, createdAt: 1 });
    res.json({ lessons });
  } catch (err) {
    next(err);
  }
};

exports.createLesson = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const { title, description = '', videoUrl, durationMinutes = 10, order, isFreePreview } =
      req.body;

    const videoFile = req.files?.video?.[0];
    const resourceFile = req.files?.resource?.[0];

    const finalVideoUrl = videoFile
      ? `/uploads/videos/${videoFile.filename}`
      : (videoUrl || '').trim();

    if (!finalVideoUrl) {
      return res.status(400).json({ message: 'Please provide a video URL or upload a video file.' });
    }

    const existingCount = await Lesson.countDocuments({ course: courseId });
    const resources = [];
    if (resourceFile) {
      resources.push({
        title: req.body.resourceTitle?.trim() || resourceFile.originalname,
        fileUrl: `/uploads/resources/${resourceFile.filename}`,
        fileType: resourceFile.originalname.split('.').pop().toUpperCase(),
      });
    }

    const lesson = await Lesson.create({
      course: courseId,
      title,
      description,
      videoUrl: finalVideoUrl,
      durationMinutes: Number(durationMinutes) || 10,
      order: order ? Number(order) : existingCount + 1,
      isFreePreview: isFreePreview === 'true' || isFreePreview === true,
      resources,
    });

    // Recalculate progress for all enrolled students because total lesson count changed
    const enrollments = await Enrollment.find({ course: courseId }).select('student');
    await Promise.all(
      enrollments.map((en) => recalculateEnrollmentProgress(en.student, courseId))
    );

    res.status(201).json({ lesson, message: 'Lesson added successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.updateLesson = async (req, res, next) => {
  try {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found.' });
    }

    const course = await Course.findById(lesson.course);
    if (!course) {
      return res.status(404).json({ message: 'Parent course not found.' });
    }
    if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to modify this lesson.' });
    }

    const { title, description, videoUrl, durationMinutes, order, isFreePreview } = req.body;
    const videoFile = req.files?.video?.[0];
    const resourceFile = req.files?.resource?.[0];

    if (title !== undefined) lesson.title = title;
    if (description !== undefined) lesson.description = description;
    if (durationMinutes !== undefined) lesson.durationMinutes = Number(durationMinutes) || 10;
    if (order !== undefined) lesson.order = Number(order) || lesson.order;
    if (isFreePreview !== undefined) {
      lesson.isFreePreview = isFreePreview === 'true' || isFreePreview === true;
    }

    if (videoFile) {
      lesson.videoUrl = `/uploads/videos/${videoFile.filename}`;
    } else if (videoUrl) {
      lesson.videoUrl = videoUrl.trim();
    }

    if (resourceFile) {
      lesson.resources.push({
        title: req.body.resourceTitle?.trim() || resourceFile.originalname,
        fileUrl: `/uploads/resources/${resourceFile.filename}`,
        fileType: resourceFile.originalname.split('.').pop().toUpperCase(),
      });
    }

    await lesson.save();
    res.json({ lesson, message: 'Lesson updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.deleteLesson = async (req, res, next) => {
  try {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found.' });
    }

    const course = await Course.findById(lesson.course);
    if (course && req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to delete this lesson.' });
    }

    const courseId = lesson.course;
    await Lesson.findByIdAndDelete(lesson._id);

    const enrollments = await Enrollment.find({ course: courseId });
    await Promise.all(
      enrollments.map((en) => recalculateEnrollmentProgress(en.student, courseId))
    );

    res.json({ message: 'Lesson deleted successfully.' });
  } catch (err) {
    next(err);
  }
};
