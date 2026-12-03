const express = require('express');
const lessonController = require('../controllers/lessonController');
const {
  authenticate,
  optionalAuth,
  requireCourseOwnerOrAdmin,
} = require('../middleware/auth');
const { uploadLessonMedia } = require('../middleware/upload');

const router = express.Router();

router.get('/course/:courseId', optionalAuth, lessonController.getCourseLessons);

router.post(
  '/course/:courseId',
  authenticate,
  requireCourseOwnerOrAdmin,
  uploadLessonMedia.fields([
    { name: 'video', maxCount: 1 },
    { name: 'resource', maxCount: 1 },
  ]),
  lessonController.createLesson
);

router.put(
  '/:id',
  authenticate,
  uploadLessonMedia.fields([
    { name: 'video', maxCount: 1 },
    { name: 'resource', maxCount: 1 },
  ]),
  lessonController.updateLesson
);

router.delete('/:id', authenticate, lessonController.deleteLesson);

module.exports = router;
