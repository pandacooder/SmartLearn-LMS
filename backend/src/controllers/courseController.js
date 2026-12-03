const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Quiz = require('../models/Quiz');
const QuizResult = require('../models/QuizResult');
const Certificate = require('../models/Certificate');

exports.getCourses = async (req, res, next) => {
  try {
    const { search = '', category = '', difficulty = '', sort = 'newest', includeUnpublished } =
      req.query;

    const filter = {};
    // Only admins/instructors requesting unpublished get unpublished courses
    if (!(includeUnpublished === 'true' && req.user && ['admin', 'instructor'].includes(req.user.role))) {
      filter.isPublished = true;
    }

    if (category) filter.category = category;
    if (difficulty && ['Beginner', 'Intermediate', 'Advanced'].includes(difficulty)) {
      filter.difficulty = difficulty;
    }
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { tags: regex }];
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'popular') sortObj = { enrollmentCount: -1, createdAt: -1 };
    if (sort === 'title') sortObj = { title: 1 };

    const courses = await Course.find(filter)
      .populate('instructor', 'name avatar headline')
      .populate('category', 'name slug color icon')
      .sort(sortObj)
      .lean();

    const courseIds = courses.map((c) => c._id);

    const [lessonCounts, enrollments] = await Promise.all([
      Lesson.aggregate([
        { $match: { course: { $in: courseIds } } },
        { $group: { _id: '$course', count: { $sum: 1 } } },
      ]),
      req.user
        ? Enrollment.find({ student: req.user._id, course: { $in: courseIds } }).lean()
        : Promise.resolve([]),
    ]);

    const lessonCountMap = new Map(lessonCounts.map((l) => [l._id.toString(), l.count]));
    const enrollmentMap = new Map(enrollments.map((e) => [e.course.toString(), e]));

    const enriched = courses.map((course) => {
      const enrollment = enrollmentMap.get(course._id.toString());
      return {
        ...course,
        lessonCount: lessonCountMap.get(course._id.toString()) || 0,
        isEnrolled: Boolean(enrollment),
        progressPercentage: enrollment ? enrollment.progressPercentage : 0,
        enrollmentStatus: enrollment ? enrollment.status : null,
      };
    });

    res.json({ courses: enriched });
  } catch (err) {
    next(err);
  }
};

exports.getMyTeachingCourses = async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { instructor: req.user._id };
    const courses = await Course.find(filter)
      .populate('instructor', 'name email avatar')
      .populate('category', 'name color')
      .sort({ createdAt: -1 })
      .lean();

    const courseIds = courses.map((c) => c._id);
    const [lessons, assignments, quizzes, enrollments] = await Promise.all([
      Lesson.aggregate([
        { $match: { course: { $in: courseIds } } },
        { $group: { _id: '$course', count: { $sum: 1 } } },
      ]),
      Assignment.aggregate([
        { $match: { course: { $in: courseIds } } },
        { $group: { _id: '$course', count: { $sum: 1 } } },
      ]),
      Quiz.aggregate([
        { $match: { course: { $in: courseIds } } },
        { $group: { _id: '$course', count: { $sum: 1 } } },
      ]),
      Enrollment.aggregate([
        { $match: { course: { $in: courseIds } } },
        {
          $group: {
            _id: '$course',
            count: { $sum: 1 },
            avgProgress: { $avg: '$progressPercentage' },
          },
        },
      ]),
    ]);

    const toMap = (arr) => new Map(arr.map((x) => [x._id.toString(), x]));
    const lMap = toMap(lessons);
    const aMap = toMap(assignments);
    const qMap = toMap(quizzes);
    const eMap = toMap(enrollments);

    const enriched = courses.map((c) => {
      const id = c._id.toString();
      const eInfo = eMap.get(id);
      return {
        ...c,
        lessonCount: lMap.get(id)?.count || 0,
        assignmentCount: aMap.get(id)?.count || 0,
        quizCount: qMap.get(id)?.count || 0,
        enrolledStudents: eInfo?.count || c.enrollmentCount || 0,
        avgProgress: Math.round(eInfo?.avgProgress || 0),
      };
    });

    res.json({ courses: enriched });
  } catch (err) {
    next(err);
  }
};

exports.getCourseById = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('instructor', 'name email avatar headline bio')
      .populate('category', 'name slug color icon')
      .lean();

    if (!course) {
      return res.status(404).json({ message: 'Course not found.' });
    }

    const [lessons, assignmentsCount, quizzesCount, enrollment] = await Promise.all([
      Lesson.find({ course: course._id })
        .sort({ order: 1, createdAt: 1 })
        .select('title description durationMinutes order isFreePreview resources')
        .lean(),
      Assignment.countDocuments({ course: course._id }),
      Quiz.countDocuments({ course: course._id }),
      req.user
        ? Enrollment.findOne({ student: req.user._id, course: course._id }).lean()
        : Promise.resolve(null),
    ]);

    res.json({
      course: {
        ...course,
        lessons,
        lessonCount: lessons.length,
        assignmentsCount,
        quizzesCount,
        isEnrolled: Boolean(enrollment),
        enrollment,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.createCourse = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      difficulty = 'Beginner',
      duration = '4 hours',
      isPublished = true,
      tags,
      thumbnail,
      instructor,
    } = req.body;

    const thumbnailUrl = req.file
      ? `/uploads/thumbnails/${req.file.filename}`
      : thumbnail || '/uploads/thumbnails/default-course.svg';

    const parsedTags = Array.isArray(tags)
      ? tags
      : typeof tags === 'string' && tags.trim()
      ? tags.split(',').map((t) => t.trim()).filter(Boolean)
      : [];

    const assignedInstructor =
      req.user.role === 'admin' && instructor ? instructor : req.user._id;

    const course = await Course.create({
      title,
      description,
      category,
      difficulty,
      duration,
      isPublished: isPublished === 'false' || isPublished === false ? false : true,
      tags: parsedTags,
      thumbnail: thumbnailUrl,
      instructor: assignedInstructor,
    });

    const populated = await Course.findById(course._id)
      .populate('instructor', 'name avatar headline')
      .populate('category', 'name color icon');

    res.status(201).json({ course: populated, message: 'Course created successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.updateCourse = async (req, res, next) => {
  try {
    const course = req.course;
    const { title, description, category, difficulty, duration, isPublished, tags, thumbnail } =
      req.body;

    if (title !== undefined) course.title = title;
    if (description !== undefined) course.description = description;
    if (category !== undefined) course.category = category;
    if (difficulty !== undefined) course.difficulty = difficulty;
    if (duration !== undefined) course.duration = duration;
    if (isPublished !== undefined) {
      course.isPublished = isPublished === 'false' || isPublished === false ? false : true;
    }
    if (tags !== undefined) {
      course.tags = Array.isArray(tags)
        ? tags
        : typeof tags === 'string'
        ? tags.split(',').map((t) => t.trim()).filter(Boolean)
        : [];
    }
    if (req.file) {
      course.thumbnail = `/uploads/thumbnails/${req.file.filename}`;
    } else if (thumbnail) {
      course.thumbnail = thumbnail;
    }

    await course.save();

    const populated = await Course.findById(course._id)
      .populate('instructor', 'name avatar headline')
      .populate('category', 'name color icon');

    res.json({ course: populated, message: 'Course updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.deleteCourse = async (req, res, next) => {
  try {
    const courseId = req.course._id;
    await Promise.all([
      Lesson.deleteMany({ course: courseId }),
      Enrollment.deleteMany({ course: courseId }),
      Assignment.deleteMany({ course: courseId }),
      Submission.deleteMany({ course: courseId }),
      Quiz.deleteMany({ course: courseId }),
      QuizResult.deleteMany({ course: courseId }),
      Certificate.deleteMany({ course: courseId }),
      Course.findByIdAndDelete(courseId),
    ]);

    res.json({ message: 'Course and all associated materials deleted.' });
  } catch (err) {
    next(err);
  }
};

exports.addCourseResource = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a study material file.' });
    }
    const course = req.course;
    const title = req.body.title?.trim() || req.file.originalname;
    const sizeKB = Math.max(1, Math.round(req.file.size / 1024));
    const fileType = req.file.originalname.split('.').pop().toUpperCase();

    course.resources.push({
      title,
      fileUrl: `/uploads/resources/${req.file.filename}`,
      fileType,
      fileSize: sizeKB >= 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`,
    });

    await course.save();
    res.status(201).json({ resources: course.resources, message: 'Resource uploaded.' });
  } catch (err) {
    next(err);
  }
};

exports.deleteCourseResource = async (req, res, next) => {
  try {
    const course = req.course;
    course.resources = course.resources.filter(
      (r) => r._id.toString() !== req.params.resourceId
    );
    await course.save();
    res.json({ resources: course.resources, message: 'Resource removed.' });
  } catch (err) {
    next(err);
  }
};
