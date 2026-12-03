const express = require('express');
const { body } = require('express-validator');
const assignmentController = require('../controllers/assignmentController');
const {
  authenticate,
  requireCourseAccess,
  requireCourseOwnerOrAdmin,
} = require('../middleware/auth');
const { uploadResource, uploadSubmission } = require('../middleware/upload');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);

router.get('/my', assignmentController.getMyAssignments);
router.get('/course/:courseId', requireCourseAccess, assignmentController.getCourseAssignments);

router.post(
  '/course/:courseId',
  requireCourseOwnerOrAdmin,
  uploadResource.single('attachment'),
  [
    body('title').trim().notEmpty().withMessage('Assignment title is required.'),
    body('description').trim().notEmpty().withMessage('Assignment description is required.'),
    body('dueDate').notEmpty().withMessage('Due date is required.'),
    validate,
  ],
  assignmentController.createAssignment
);

router.put('/:id', assignmentController.updateAssignment);
router.delete('/:id', assignmentController.deleteAssignment);

router.post(
  '/:id/submit',
  uploadSubmission.single('file'),
  assignmentController.submitAssignment
);

router.get('/:id/submissions', assignmentController.getAssignmentSubmissions);
router.put('/submissions/:submissionId/grade', assignmentController.gradeSubmission);

module.exports = router;
