const express = require('express');
const { body } = require('express-validator');
const announcementController = require('../controllers/announcementController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);

router.get('/', announcementController.getAnnouncements);

router.post(
  '/',
  authorize('admin', 'instructor'),
  [
    body('title').trim().notEmpty().withMessage('Announcement title is required.'),
    body('content').trim().notEmpty().withMessage('Announcement content is required.'),
    validate,
  ],
  announcementController.createAnnouncement
);

router.put('/:id', authorize('admin', 'instructor'), announcementController.updateAnnouncement);
router.delete('/:id', authorize('admin', 'instructor'), announcementController.deleteAnnouncement);

module.exports = router;
