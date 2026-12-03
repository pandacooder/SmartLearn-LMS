const Quiz = require('../models/Quiz');
const QuizResult = require('../models/QuizResult');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { todayDateString } = require('../utils/progressHelper');

function stripCorrectAnswers(quizObj) {
  return {
    ...quizObj,
    questions: (quizObj.questions || []).map((q) => ({
      questionText: q.questionText,
      options: q.options,
    })),
  };
}

exports.getMyQuizzes = async (req, res, next) => {
  try {
    if (req.user.role === 'student') {
      const enrollments = await Enrollment.find({ student: req.user._id }).select('course');
      const courseIds = enrollments.map((e) => e.course);

      const quizzes = await Quiz.find({ course: { $in: courseIds } })
        .populate('course', 'title')
        .sort({ createdAt: -1 })
        .lean();

      const results = await QuizResult.find({
        student: req.user._id,
        quiz: { $in: quizzes.map((q) => q._id) },
      })
        .sort({ completedAt: -1 })
        .lean();

      const resultMap = new Map();
      for (const r of results) {
        const key = r.quiz.toString();
        if (!resultMap.has(key)) resultMap.set(key, []);
        resultMap.get(key).push(r);
      }

      const safeQuizzes = quizzes.map((q) => {
        const attempts = resultMap.get(q._id.toString()) || [];
        const bestScore = attempts.length
          ? Math.max(...attempts.map((a) => a.percentage))
          : null;
        return {
          ...stripCorrectAnswers(q),
          questionCount: q.questions.length,
          attemptsCount: attempts.length,
          bestPercentage: bestScore,
          passed: attempts.some((a) => a.passed),
          lastAttempt: attempts[0] || null,
        };
      });

      return res.json({ quizzes: safeQuizzes });
    }

    // Instructor or Admin
    const filter = req.user.role === 'admin' ? {} : { instructor: req.user._id };
    const quizzes = await Quiz.find(filter)
      .populate('course', 'title')
      .sort({ createdAt: -1 })
      .lean();

    const attemptStats = await QuizResult.aggregate([
      { $match: { quiz: { $in: quizzes.map((q) => q._id) } } },
      {
        $group: {
          _id: '$quiz',
          attemptsCount: { $sum: 1 },
          avgPercentage: { $avg: '$percentage' },
        },
      },
    ]);

    const statMap = new Map(attemptStats.map((s) => [s._id.toString(), s]));
    const enriched = quizzes.map((q) => {
      const stat = statMap.get(q._id.toString());
      return {
        ...q,
        questionCount: q.questions.length,
        attemptsCount: stat?.attemptsCount || 0,
        avgPercentage: Math.round(stat?.avgPercentage || 0),
      };
    });

    res.json({ quizzes: enriched });
  } catch (err) {
    next(err);
  }
};

exports.getCourseQuizzes = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const quizzes = await Quiz.find({ course: courseId }).sort({ createdAt: -1 }).lean();

    const isPrivileged =
      req.user.role === 'admin' || req.course.instructor.equals(req.user._id);

    const payload = quizzes.map((q) => (isPrivileged ? q : stripCorrectAnswers(q)));
    res.json({ quizzes: payload });
  } catch (err) {
    next(err);
  }
};

exports.getQuizById = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id).populate('course', 'title instructor').lean();
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found.' });
    }

    const isPrivileged =
      req.user.role === 'admin' || quiz.course.instructor.equals(req.user._id);

    if (!isPrivileged) {
      const enrollment = await Enrollment.findOne({
        student: req.user._id,
        course: quiz.course._id,
      });
      if (!enrollment) {
        return res.status(403).json({ message: 'Enroll in the course to take this quiz.' });
      }
      return res.json({ quiz: stripCorrectAnswers(quiz) });
    }

    res.json({ quiz: req.query.includeAnswers === 'true' ? quiz : stripCorrectAnswers(quiz) });
  } catch (err) {
    next(err);
  }
};

exports.createQuiz = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const {
      title,
      description = '',
      timeLimitMinutes = 15,
      passingPercentage = 60,
      questions,
    } = req.body;

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ message: 'Quiz must contain at least one question.' });
    }

    const quiz = await Quiz.create({
      course: courseId,
      instructor: req.course.instructor || req.user._id,
      title,
      description,
      timeLimitMinutes: Number(timeLimitMinutes) || 15,
      passingPercentage: Number(passingPercentage) || 60,
      questions,
    });

    const populated = await Quiz.findById(quiz._id).populate('course', 'title');
    res.status(201).json({ quiz: populated, message: 'Quiz created successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.updateQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found.' });
    }

    const course = await Course.findById(quiz.course);
    if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to edit this quiz.' });
    }

    const { title, description, timeLimitMinutes, passingPercentage, questions } = req.body;
    if (title !== undefined) quiz.title = title;
    if (description !== undefined) quiz.description = description;
    if (timeLimitMinutes !== undefined) quiz.timeLimitMinutes = Number(timeLimitMinutes) || 15;
    if (passingPercentage !== undefined) quiz.passingPercentage = Number(passingPercentage) || 60;
    if (Array.isArray(questions) && questions.length > 0) quiz.questions = questions;

    await quiz.save();
    res.json({ quiz, message: 'Quiz updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.deleteQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found.' });
    }

    const course = await Course.findById(quiz.course);
    if (course && req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to delete this quiz.' });
    }

    await QuizResult.deleteMany({ quiz: quiz._id });
    await Quiz.findByIdAndDelete(quiz._id);
    res.json({ message: 'Quiz deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.submitQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found.' });
    }

    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: quiz.course,
    });
    if (!enrollment && req.user.role === 'student') {
      return res.status(403).json({ message: 'You must be enrolled in this course to submit.' });
    }

    const { answers = [], timeTakenSeconds = 0 } = req.body;
    const totalQuestions = quiz.questions.length;
    let score = 0;

    const evaluatedAnswers = quiz.questions.map((question, idx) => {
      const selected =
        typeof answers[idx] === 'number' ? answers[idx] : Number.isInteger(answers[idx]) ? answers[idx] : -1;
      const isCorrect = selected === question.correctOptionIndex;
      if (isCorrect) score += 1;
      return {
        questionIndex: idx,
        selectedOptionIndex: selected,
        isCorrect,
      };
    });

    const percentage = Math.round((score / totalQuestions) * 100);
    const passed = percentage >= quiz.passingPercentage;

    const result = await QuizResult.create({
      quiz: quiz._id,
      course: quiz.course,
      student: req.user._id,
      answers: evaluatedAnswers,
      score,
      totalQuestions,
      percentage,
      passed,
      timeTakenSeconds: Math.max(0, Number(timeTakenSeconds) || 0),
      completedAt: new Date(),
    });

    if (enrollment) {
      enrollment.activityLog.push({
        date: todayDateString(),
        minutesSpent: Math.max(5, Math.ceil((Number(timeTakenSeconds) || 60) / 60)),
        action: 'quiz_completed',
      });
      enrollment.lastAccessedAt = new Date();
      await enrollment.save();
    }

    const review = quiz.questions.map((q, idx) => ({
      questionText: q.questionText,
      options: q.options,
      correctOptionIndex: q.correctOptionIndex,
      selectedOptionIndex: evaluatedAnswers[idx].selectedOptionIndex,
      isCorrect: evaluatedAnswers[idx].isCorrect,
      explanation: q.explanation,
    }));

    res.status(201).json({
      result,
      review,
      passingPercentage: quiz.passingPercentage,
      message: passed ? 'Congratulations! You passed the quiz.' : 'Quiz submitted. Review your answers.',
    });
  } catch (err) {
    next(err);
  }
};

exports.getMyQuizResults = async (req, res, next) => {
  try {
    const results = await QuizResult.find({ student: req.user._id })
      .populate('quiz', 'title passingPercentage timeLimitMinutes')
      .populate('course', 'title')
      .sort({ completedAt: -1 })
      .lean();

    res.json({ results });
  } catch (err) {
    next(err);
  }
};

exports.getQuizResultsForInstructor = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found.' });
    }

    const course = await Course.findById(quiz.course);
    if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to view quiz results.' });
    }

    const results = await QuizResult.find({ quiz: quiz._id })
      .populate('student', 'name email')
      .sort({ completedAt: -1 })
      .lean();

    res.json({ quiz, results });
  } catch (err) {
    next(err);
  }
};
