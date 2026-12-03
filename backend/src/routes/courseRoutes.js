const express = require('express');
const { body } = require('express-validator');
const courseController = require('../controllers/courseController');
const {
  authenticate,
  optionalAuth,
  authorize,
  requireCourseOwnerOrAdmin,
} = require('../middleware/auth');
const { uploadThumbnail, uploadResource } = require('../middleware/upload');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/', optionalAuth, courseController.getCourses);
router.get(
  '/my-teaching',
  authenticate,
  authorize('instructor', 'admin'),
  courseController.getMyTeachingCourses
);
router.get('/:id', optionalAuth, courseController.getCourseById);

router.post(
  '/',
  authenticate,
  authorize('instructor', 'admin'),
  uploadThumbnail.single('thumbnail'),
  [
    body('title').trim().isLength({ min: 3 }).withMessage('Course title must be at least 3 chars.'),
    body('description').trim().notEmpty().withMessage('Course description is required.'),
    body('category').notEmpty().withMessage('Course category is required.'),
    validate,
  ],
  courseController.createCourse
);

router.put(
  '/:id',
  authenticate,
  requireCourseOwnerOrAdmin,
  uploadThumbnail.single('thumbnail'),
  courseController.updateCourse
);

router.delete('/:id', authenticate, requireCourseOwnerOrAdmin, courseController.deleteCourse);

router.post(
  '/:id/resources',
  authenticate,
  requireCourseOwnerOrAdmin,
  uploadResource.single('resource'),
  courseController.addCourseResource
);

router.delete(
  '/:id/resources/:resourceId',
  authenticate,
  requireCourseOwnerOrAdmin,
  courseController.deleteCourseResource
);

module.exports = router;
