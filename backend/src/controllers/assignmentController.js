const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { todayDateString } = require('../utils/progressHelper');

exports.getMyAssignments = async (req, res, next) => {
  try {
    if (req.user.role === 'student') {
      const enrollments = await Enrollment.find({ student: req.user._id }).select('course');
      const courseIds = enrollments.map((e) => e.course);

      const assignments = await Assignment.find({ course: { $in: courseIds } })
        .populate('course', 'title thumbnail')
        .populate('instructor', 'name')
        .sort({ dueDate: 1 })
        .lean();

      const submissions = await Submission.find({
        student: req.user._id,
        assignment: { $in: assignments.map((a) => a._id) },
      }).lean();

      const subMap = new Map(submissions.map((s) => [s.assignment.toString(), s]));

      const enriched = assignments.map((a) => ({
        ...a,
        submission: subMap.get(a._id.toString()) || null,
      }));

      return res.json({ assignments: enriched });
    }

    // Instructor or Admin
    const courseFilter = req.user.role === 'admin' ? {} : { instructor: req.user._id };
    const courses = await Course.find(courseFilter).select('_id');
    const courseIds = courses.map((c) => c._id);

    const assignments = await Assignment.find({ course: { $in: courseIds } })
      .populate('course', 'title')
      .populate('instructor', 'name')
      .sort({ dueDate: -1 })
      .lean();

    const subStats = await Submission.aggregate([
      { $match: { assignment: { $in: assignments.map((a) => a._id) } } },
      {
        $group: {
          _id: '$assignment',
          total: { $sum: 1 },
          pending: {
            $sum: { $cond: [{ $eq: ['$status', 'submitted'] }, 1, 0] },
          },
          graded: {
            $sum: { $cond: [{ $eq: ['$status', 'graded'] }, 1, 0] },
          },
        },
      },
    ]);

    const statMap = new Map(subStats.map((s) => [s._id.toString(), s]));
    const enriched = assignments.map((a) => ({
      ...a,
      submissionStats: statMap.get(a._id.toString()) || { total: 0, pending: 0, graded: 0 },
    }));

    res.json({ assignments: enriched });
  } catch (err) {
    next(err);
  }
};

exports.getCourseAssignments = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const assignments = await Assignment.find({ course: courseId })
      .populate('instructor', 'name')
      .sort({ dueDate: 1 })
      .lean();

    if (req.user.role === 'student') {
      const submissions = await Submission.find({
        student: req.user._id,
        assignment: { $in: assignments.map((a) => a._id) },
      }).lean();
      const subMap = new Map(submissions.map((s) => [s.assignment.toString(), s]));
      return res.json({
        assignments: assignments.map((a) => ({
          ...a,
          submission: subMap.get(a._id.toString()) || null,
        })),
      });
    }

    res.json({ assignments });
  } catch (err) {
    next(err);
  }
};

exports.createAssignment = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const { title, description, dueDate, maxScore = 100 } = req.body;

    const assignment = await Assignment.create({
      course: courseId,
      instructor: req.course.instructor || req.user._id,
      title,
      description,
      dueDate: new Date(dueDate),
      maxScore: Number(maxScore) || 100,
      attachmentUrl: req.file ? `/uploads/resources/${req.file.filename}` : '',
    });

    const populated = await Assignment.findById(assignment._id)
      .populate('course', 'title')
      .populate('instructor', 'name');

    res.status(201).json({ assignment: populated, message: 'Assignment created successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.updateAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found.' });
    }

    const course = await Course.findById(assignment.course);
    if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to update this assignment.' });
    }

    const { title, description, dueDate, maxScore } = req.body;
    if (title !== undefined) assignment.title = title;
    if (description !== undefined) assignment.description = description;
    if (dueDate !== undefined) assignment.dueDate = new Date(dueDate);
    if (maxScore !== undefined) assignment.maxScore = Number(maxScore) || 100;

    await assignment.save();
    res.json({ assignment, message: 'Assignment updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.deleteAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found.' });
    }

    const course = await Course.findById(assignment.course);
    if (course && req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to delete this assignment.' });
    }

    await Submission.deleteMany({ assignment: assignment._id });
    await Assignment.findByIdAndDelete(assignment._id);

    res.json({ message: 'Assignment deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.submitAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found.' });
    }

    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: assignment.course,
    });
    if (!enrollment) {
      return res.status(403).json({ message: 'You must be enrolled in this course to submit.' });
    }

    const content = (req.body.content || '').trim();
    if (!content && !req.file) {
      return res
        .status(400)
        .json({ message: 'Please provide written work or upload a submission file.' });
    }

    const updateData = {
      course: assignment.course,
      content,
      submittedAt: new Date(),
      status: 'submitted',
      grade: null,
      feedback: '',
      gradedBy: null,
      gradedAt: null,
    };

    if (req.file) {
      updateData.fileUrl = `/uploads/submissions/${req.file.filename}`;
      updateData.fileName = req.file.originalname;
    }

    const submission = await Submission.findOneAndUpdate(
      { assignment: assignment._id, student: req.user._id },
      { $set: updateData },
      { new: true, upsert: true, runValidators: true }
    );

    enrollment.activityLog.push({
      date: todayDateString(),
      minutesSpent: 20,
      action: 'assignment_submitted',
    });
    enrollment.lastAccessedAt = new Date();
    await enrollment.save();

    res.status(201).json({ submission, message: 'Assignment submitted successfully!' });
  } catch (err) {
    next(err);
  }
};

exports.getAssignmentSubmissions = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found.' });
    }

    const course = await Course.findById(assignment.course);
    if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to view submissions.' });
    }

    const submissions = await Submission.find({ assignment: assignment._id })
      .populate('student', 'name email avatar')
      .populate('gradedBy', 'name')
      .sort({ submittedAt: -1 })
      .lean();

    res.json({ assignment, submissions });
  } catch (err) {
    next(err);
  }
};

exports.gradeSubmission = async (req, res, next) => {
  try {
    const submission = await Submission.findById(req.params.submissionId);
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found.' });
    }

    const [course, assignment] = await Promise.all([
      Course.findById(submission.course),
      Assignment.findById(submission.assignment),
    ]);

    if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to grade this submission.' });
    }

    const gradeNum = Number(req.body.grade);
    const maxScore = assignment?.maxScore || 100;
    if (Number.isNaN(gradeNum) || gradeNum < 0 || gradeNum > maxScore) {
      return res.status(400).json({ message: `Grade must be between 0 and ${maxScore}.` });
    }

    submission.grade = gradeNum;
    submission.feedback = (req.body.feedback || '').trim();
    submission.status = 'graded';
    submission.gradedBy = req.user._id;
    submission.gradedAt = new Date();

    await submission.save();

    const populated = await Submission.findById(submission._id)
      .populate('student', 'name email avatar')
      .populate('gradedBy', 'name');

    res.json({ submission: populated, message: 'Submission graded successfully.' });
  } catch (err) {
    next(err);
  }
};
