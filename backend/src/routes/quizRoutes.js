const express = require('express');
const { body } = require('express-validator');
const quizController = require('../controllers/quizController');
const {
  authenticate,
  requireCourseAccess,
  requireCourseOwnerOrAdmin,
} = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);

// Static routes must precede /:id
router.get('/my', quizController.getMyQuizzes);
router.get('/results/my', quizController.getMyQuizResults);
router.get('/course/:courseId', requireCourseAccess, quizController.getCourseQuizzes);

router.post(
  '/course/:courseId',
  requireCourseOwnerOrAdmin,
  [
    body('title').trim().notEmpty().withMessage('Quiz title is required.'),
    body('questions').isArray({ min: 1 }).withMessage('At least one question is required.'),
    validate,
  ],
  quizController.createQuiz
);

router.get('/:id', quizController.getQuizById);
router.put('/:id', quizController.updateQuiz);
router.delete('/:id', quizController.deleteQuiz);
router.post('/:id/submit', quizController.submitQuiz);
router.get('/:id/results', quizController.getQuizResultsForInstructor);

module.exports = router;
