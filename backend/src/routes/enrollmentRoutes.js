const express = require('express');
const enrollmentController = require('../controllers/enrollmentController');
const {
  authenticate,
  authorize,
  requireCourseOwnerOrAdmin,
} = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.post('/enroll/:courseId', enrollmentController.enrollInCourse);
router.get('/my', enrollmentController.getMyEnrollments);
router.get('/all', authorize('admin'), enrollmentController.getAllEnrollments);
router.get('/course/:courseId', requireCourseOwnerOrAdmin, enrollmentController.getCourseEnrollments);
router.post('/progress/:courseId/lesson/:lessonId', enrollmentController.toggleLessonCompletion);
router.post('/access/:courseId/:lessonId', enrollmentController.recordLessonAccess);

module.exports = router;
