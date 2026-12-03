const Certificate = require('../models/Certificate');
const Enrollment = require('../models/Enrollment');
const { ensureCertificate } = require('../utils/progressHelper');
const { streamCertificatePDF } = require('../utils/pdfGenerator');

exports.getMyCertificates = async (req, res, next) => {
  try {
    const [certificates, enrollments] = await Promise.all([
      Certificate.find({ student: req.user._id })
        .populate({
          path: 'course',
          select: 'title thumbnail difficulty duration category',
          populate: { path: 'category', select: 'name' },
        })
        .sort({ issuedAt: -1 })
        .lean(),
      Enrollment.find({ student: req.user._id })
        .populate('course', 'title thumbnail duration difficulty')
        .lean(),
    ]);

    const certCourseIds = new Set(certificates.map((c) => c.course?._id?.toString()));
    const inProgress = enrollments
      .filter((e) => e.course && !certCourseIds.has(e.course._id.toString()))
      .map((e) => ({
        course: e.course,
        progressPercentage: e.progressPercentage,
        status: e.status,
      }));

    res.json({ certificates, inProgress });
  } catch (err) {
    next(err);
  }
};

exports.claimCertificate = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const enrollment = await Enrollment.findOne({ student: req.user._id, course: courseId });

    if (!enrollment) {
      return res.status(404).json({ message: 'You are not enrolled in this course.' });
    }
    if (enrollment.progressPercentage < 100) {
      return res.status(400).json({
        message: 'Complete 100% of lessons in this course to earn your certificate.',
      });
    }

    const certificate = await ensureCertificate(req.user._id, courseId);
    res.json({ certificate, message: 'Certificate ready!' });
  } catch (err) {
    next(err);
  }
};

exports.downloadCertificate = async (req, res, next) => {
  try {
    const certificate = await Certificate.findById(req.params.id);
    if (!certificate) {
      return res.status(404).json({ message: 'Certificate not found.' });
    }

    if (req.user.role !== 'admin' && !certificate.student.equals(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to download this certificate.' });
    }

    streamCertificatePDF(res, certificate);
  } catch (err) {
    next(err);
  }
};

exports.verifyCertificate = async (req, res, next) => {
  try {
    const certificate = await Certificate.findOne({
      certificateId: req.params.certificateId,
    }).lean();
    if (!certificate) {
      return res.status(404).json({ message: 'Certificate ID not found.' });
    }
    res.json({ valid: true, certificate });
  } catch (err) {
    next(err);
  }
};
