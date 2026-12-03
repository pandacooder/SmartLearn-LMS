const express = require('express');
const certificateController = require('../controllers/certificateController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/verify/:certificateId', certificateController.verifyCertificate);

router.use(authenticate);

router.get('/my', certificateController.getMyCertificates);
router.post('/claim/:courseId', certificateController.claimCertificate);
router.get('/:id/download', certificateController.downloadCertificate);

module.exports = router;
