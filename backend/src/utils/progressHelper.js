const crypto = require('crypto');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const User = require('../models/User');
const Certificate = require('../models/Certificate');

/**
 * Ensure a certificate exists when a student completes 100% of a course.
 */
async function ensureCertificate(studentId, courseId) {
  let cert = await Certificate.findOne({ student: studentId, course: courseId });
  if (cert) return cert;

  const [student, course] = await Promise.all([
    User.findById(studentId).select('name'),
    Course.findById(courseId).populate('instructor', 'name'),
  ]);

  if (!student || !course) return null;

  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  const certificateId = `SL-${year}-${suffix}`;

  cert = await Certificate.create({
    certificateId,
    student: studentId,
    course: courseId,
    studentName: student.name,
    courseTitle: course.title,
    instructorName: course.instructor?.name || 'SmartLearn Faculty',
    issuedAt: new Date(),
  });

  return cert;
}

/**
 * Recalculate enrollment progress percentage based on current course lessons,
 * update status to completed at 100%, and automatically issue a certificate.
 */
async function recalculateEnrollmentProgress(studentId, courseId, activityEntry = null) {
  const [enrollment, lessons] = await Promise.all([
    Enrollment.findOne({ student: studentId, course: courseId }),
    Lesson.find({ course: courseId }).select('_id'),
  ]);

  if (!enrollment) return { enrollment: null, certificate: null };

  const validLessonIds = new Set(lessons.map((l) => l._id.toString()));
  enrollment.completedLessons = enrollment.completedLessons.filter((id) =>
    validLessonIds.has(id.toString())
  );

  const totalLessons = lessons.length;
  const completedCount = enrollment.completedLessons.length;

  enrollment.progressPercentage =
    totalLessons === 0 ? 0 : Math.min(100, Math.round((completedCount / totalLessons) * 100));

  if (activityEntry) {
    enrollment.activityLog.push(activityEntry);
  }

  let certificate = null;
  if (totalLessons > 0 && completedCount >= totalLessons) {
    enrollment.status = 'completed';
    if (!enrollment.completedAt) {
      enrollment.completedAt = new Date();
    }
    await enrollment.save();
    certificate = await ensureCertificate(studentId, courseId);
  } else {
    enrollment.status = 'in_progress';
    enrollment.completedAt = null;
    await enrollment.save();
  }

  return { enrollment, certificate };
}

function todayDateString() {
  return new Date().toISOString().slice(0, 10);
}

module.exports = {
  ensureCertificate,
  recalculateEnrollmentProgress,
  todayDateString,
};
