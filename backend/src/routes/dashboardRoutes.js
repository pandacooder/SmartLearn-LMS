const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/public-stats', dashboardController.getPublicStats);

router.use(authenticate);

router.get('/student', dashboardController.getStudentDashboard);
router.get('/progress', dashboardController.getProgressTracking);
router.get('/instructor', authorize('instructor', 'admin'), dashboardController.getInstructorDashboard);
router.get('/admin', authorize('admin'), dashboardController.getAdminDashboard);
router.get('/admin/reports', authorize('admin'), dashboardController.getAdminReports);

module.exports = router;
