const User = require('../models/User');
const Course = require('../models/Course');
const Category = require('../models/Category');
const Enrollment = require('../models/Enrollment');
const Lesson = require('../models/Lesson');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Quiz = require('../models/Quiz');
const QuizResult = require('../models/QuizResult');
const Certificate = require('../models/Certificate');
const Announcement = require('../models/Announcement');

function buildLast7DaysActivity(enrollments) {
  const days = [];
  const dayMap = new Map();

  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    days.push({ date: key, label, minutes: 0 });
    dayMap.set(key, days[days.length - 1]);
  }

  for (const en of enrollments) {
    for (const entry of en.activityLog || []) {
      if (dayMap.has(entry.date)) {
        dayMap.get(entry.date).minutes += entry.minutesSpent || 0;
      }
    }
  }

  return days;
}

exports.getPublicStats = async (_req, res, next) => {
  try {
    const [studentsCount, instructorsCount, coursesCount, certificatesCount] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'instructor' }),
      Course.countDocuments({ isPublished: true }),
      Certificate.countDocuments(),
    ]);

    res.json({
      stats: {
        studentsCount,
        instructorsCount,
        coursesCount,
        certificatesCount,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getStudentDashboard = async (req, res, next) => {
  try {
    const studentId = req.user._id;

    const [enrollments, quizResults, certificates, announcements] = await Promise.all([
      Enrollment.find({ student: studentId })
        .populate({
          path: 'course',
          populate: [
            { path: 'instructor', select: 'name' },
            { path: 'category', select: 'name color' },
          ],
        })
        .populate('lastAccessedLesson', 'title order')
        .sort({ lastAccessedAt: -1 })
        .lean(),
      QuizResult.find({ student: studentId })
        .populate('quiz', 'title')
        .sort({ completedAt: -1 })
        .lean(),
      Certificate.countDocuments({ student: studentId }),
      Announcement.find({ isActive: true, targetRole: { $in: ['all', 'student'] } })
        .populate('author', 'name role')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const validEnrollments = enrollments.filter((e) => e.course);
    const totalEnrolled = validEnrollments.length;
    const completedCourses = validEnrollments.filter((e) => e.status === 'completed').length;
    const inProgressCourses = totalEnrolled - completedCourses;
    const overallProgress =
      totalEnrolled > 0
        ? Math.round(
            validEnrollments.reduce((acc, e) => acc + (e.progressPercentage || 0), 0) /
              totalEnrolled
          )
        : 0;

    const courseIds = validEnrollments.map((e) => e.course._id);
    const [assignments, submissions] = await Promise.all([
      Assignment.find({ course: { $in: courseIds } })
        .populate('course', 'title')
        .sort({ dueDate: 1 })
        .lean(),
      Submission.find({ student: studentId }).lean(),
    ]);

    const submittedAssignmentIds = new Set(submissions.map((s) => s.assignment.toString()));
    const upcomingAssignments = assignments
      .filter((a) => !submittedAssignmentIds.has(a._id.toString()))
      .slice(0, 6);

    const avgQuizScore =
      quizResults.length > 0
        ? Math.round(quizResults.reduce((sum, r) => sum + r.percentage, 0) / quizResults.length)
        : 0;

    res.json({
      stats: {
        totalEnrolled,
        completedCourses,
        inProgressCourses,
        overallProgress,
        certificatesCount: certificates,
        avgQuizScore,
      },
      recentCourses: validEnrollments.slice(0, 4),
      upcomingAssignments,
      learningActivity: buildLast7DaysActivity(validEnrollments),
      announcements,
    });
  } catch (err) {
    next(err);
  }
};

exports.getInstructorDashboard = async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { instructor: req.user._id };
    const courses = await Course.find(filter)
      .populate('category', 'name')
      .sort({ createdAt: -1 })
      .lean();

    const courseIds = courses.map((c) => c._id);

    const [enrollments, assignments, submissions, quizzes, announcements] = await Promise.all([
      Enrollment.find({ course: { $in: courseIds } })
        .populate('student', 'name email')
        .populate('course', 'title')
        .sort({ createdAt: -1 })
        .lean(),
      Assignment.find({ course: { $in: courseIds } }).lean(),
      Submission.find({ course: { $in: courseIds } })
        .populate('student', 'name email')
        .populate('assignment', 'title maxScore dueDate')
        .populate('course', 'title')
        .sort({ submittedAt: -1 })
        .lean(),
      Quiz.countDocuments({ course: { $in: courseIds } }),
      Announcement.find({ isActive: true, targetRole: { $in: ['all', 'instructor'] } })
        .populate('author', 'name')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const uniqueStudents = new Set(enrollments.map((e) => e.student?._id?.toString()).filter(Boolean));
    const pendingSubmissions = submissions.filter((s) => s.status === 'submitted');

    const avgCompletion =
      enrollments.length > 0
        ? Math.round(enrollments.reduce((acc, e) => acc + e.progressPercentage, 0) / enrollments.length)
        : 0;

    const courseChart = courses.slice(0, 6).map((c) => {
      const courseEnrolls = enrollments.filter((e) => e.course?._id?.toString() === c._id.toString());
      const avgProg =
        courseEnrolls.length > 0
          ? Math.round(
              courseEnrolls.reduce((s, e) => s + e.progressPercentage, 0) / courseEnrolls.length
            )
          : 0;
      return {
        title: c.title.length > 22 ? `${c.title.slice(0, 22)}...` : c.title,
        students: courseEnrolls.length,
        avgProgress: avgProg,
      };
    });

    res.json({
      stats: {
        totalCourses: courses.length,
        totalStudents: uniqueStudents.size,
        pendingGrades: pendingSubmissions.length,
        avgCompletion,
        totalAssignments: assignments.length,
        totalQuizzes: quizzes,
      },
      courseChart,
      pendingSubmissions: pendingSubmissions.slice(0, 10),
      recentEnrollments: enrollments.slice(0, 8),
      announcements,
    });
  } catch (err) {
    next(err);
  }
};

exports.getAdminDashboard = async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalStudents,
      totalInstructors,
      totalAdmins,
      totalCourses,
      publishedCourses,
      totalCategories,
      totalEnrollments,
      completedEnrollments,
      totalCertificates,
      categories,
      courses,
      enrollments,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'instructor' }),
      User.countDocuments({ role: 'admin' }),
      Course.countDocuments(),
      Course.countDocuments({ isPublished: true }),
      Category.countDocuments(),
      Enrollment.countDocuments(),
      Enrollment.countDocuments({ status: 'completed' }),
      Certificate.countDocuments(),
      Category.find().lean(),
      Course.find().populate('category', 'name').populate('instructor', 'name').lean(),
      Enrollment.find().select('createdAt progressPercentage status').lean(),
    ]);

    const coursesPerCategory = categories.map((cat) => ({
      name: cat.name,
      count: courses.filter((c) => c.category?._id?.toString() === cat._id.toString()).length,
    }));

    // Build last 6 months enrollment trend
    const months = [];
    const monthMap = new Map();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      const item = { key, label, enrollments: 0, completions: 0 };
      months.push(item);
      monthMap.set(key, item);
    }

    for (const en of enrollments) {
      const key = new Date(en.createdAt).toISOString().slice(0, 7);
      if (monthMap.has(key)) {
        monthMap.get(key).enrollments += 1;
        if (en.status === 'completed') monthMap.get(key).completions += 1;
      }
    }

    const avgPlatformProgress =
      enrollments.length > 0
        ? Math.round(
            enrollments.reduce((acc, e) => acc + (e.progressPercentage || 0), 0) / enrollments.length
          )
        : 0;

    res.json({
      stats: {
        totalUsers,
        totalStudents,
        totalInstructors,
        totalAdmins,
        totalCourses,
        publishedCourses,
        totalCategories,
        totalEnrollments,
        completedEnrollments,
        totalCertificates,
        avgPlatformProgress,
      },
      charts: {
        roleBreakdown: {
          students: totalStudents,
          instructors: totalInstructors,
          admins: totalAdmins,
        },
        coursesPerCategory,
        monthlyTrends: months,
      },
      topCourses: [...courses]
        .sort((a, b) => (b.enrollmentCount || 0) - (a.enrollmentCount || 0))
        .slice(0, 5),
    });
  } catch (err) {
    next(err);
  }
};

exports.getAdminReports = async (_req, res, next) => {
  try {
    const [courses, enrollments, submissions, quizResults] = await Promise.all([
      Course.find()
        .populate('instructor', 'name')
        .populate('category', 'name')
        .lean(),
      Enrollment.find().lean(),
      Submission.find().lean(),
      QuizResult.find().lean(),
    ]);

    const courseReports = courses.map((course) => {
      const cid = course._id.toString();
      const cEnrolls = enrollments.filter((e) => e.course.toString() === cid);
      const completed = cEnrolls.filter((e) => e.status === 'completed').length;
      const avgProgress =
        cEnrolls.length > 0
          ? Math.round(cEnrolls.reduce((s, e) => s + e.progressPercentage, 0) / cEnrolls.length)
          : 0;
      const cQuizzes = quizResults.filter((q) => q.course.toString() === cid);
      const avgQuiz =
        cQuizzes.length > 0
          ? Math.round(cQuizzes.reduce((s, q) => s + q.percentage, 0) / cQuizzes.length)
          : 0;
      const cSubs = submissions.filter((s) => s.course.toString() === cid).length;

      return {
        courseId: cid,
        title: course.title,
        category: course.category?.name || 'Uncategorized',
        instructor: course.instructor?.name || 'Instructor',
        difficulty: course.difficulty,
        enrolled: cEnrolls.length,
        completed,
        avgProgress,
        avgQuizScore: avgQuiz,
        submissionsCount: cSubs,
        isPublished: course.isPublished,
      };
    });

    res.json({ reports: courseReports });
  } catch (err) {
    next(err);
  }
};

exports.getProgressTracking = async (req, res, next) => {
  try {
    const studentId = req.user._id;
    const [enrollments, quizResults, submissions, certificates] = await Promise.all([
      Enrollment.find({ student: studentId })
        .populate({
          path: 'course',
          populate: [
            { path: 'category', select: 'name color' },
            { path: 'instructor', select: 'name' },
          ],
        })
        .populate('lastAccessedLesson', 'title order')
        .sort({ lastAccessedAt: -1 })
        .lean(),
      QuizResult.find({ student: studentId })
        .populate('quiz', 'title')
        .populate('course', 'title')
        .sort({ completedAt: -1 })
        .lean(),
      Submission.find({ student: studentId })
        .populate('assignment', 'title maxScore')
        .populate('course', 'title')
        .lean(),
      Certificate.find({ student: studentId }).lean(),
    ]);

    const validEnrollments = enrollments.filter((e) => e.course);
    const courseIds = validEnrollments.map((e) => e.course._id);

    const lessonCounts = await Lesson.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: '$course', count: { $sum: 1 } } },
    ]);
    const lessonMap = new Map(lessonCounts.map((l) => [l._id.toString(), l.count]));
    const certSet = new Set(certificates.map((c) => c.course.toString()));

    const courseProgress = validEnrollments.map((e) => ({
      enrollmentId: e._id,
      course: e.course,
      progressPercentage: e.progressPercentage,
      status: e.status,
      completedLessonsCount: e.completedLessons?.length || 0,
      totalLessonsCount: lessonMap.get(e.course._id.toString()) || 0,
      lastAccessedAt: e.lastAccessedAt,
      lastAccessedLesson: e.lastAccessedLesson,
      hasCertificate: certSet.has(e.course._id.toString()),
    }));

    const totalCompletedLessons = courseProgress.reduce(
      (s, c) => s + c.completedLessonsCount,
      0
    );
    const overallProgress =
      courseProgress.length > 0
        ? Math.round(
            courseProgress.reduce((s, c) => s + c.progressPercentage, 0) / courseProgress.length
          )
        : 0;
    const avgQuizScore =
      quizResults.length > 0
        ? Math.round(quizResults.reduce((s, r) => s + r.percentage, 0) / quizResults.length)
        : 0;

    res.json({
      summary: {
        overallProgress,
        enrolledCount: courseProgress.length,
        completedCount: courseProgress.filter((c) => c.status === 'completed').length,
        totalCompletedLessons,
        avgQuizScore,
        assignmentsSubmitted: submissions.length,
        certificatesEarned: certificates.length,
      },
      courseProgress,
      learningActivity: buildLast7DaysActivity(validEnrollments),
      quizPerformance: quizResults.slice(0, 8).reverse().map((r) => ({
        label: r.quiz?.title || 'Quiz',
        percentage: r.percentage,
      })),
    });
  } catch (err) {
    next(err);
  }
};
