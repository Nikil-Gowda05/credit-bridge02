const express = require('express');
const { authenticate } = require('../middleware/auth');
const reportsController = require('../controllers/reportsController');

const router = express.Router();

router.use(authenticate);
router.get('/summary', reportsController.getReportSummary);
router.get('/export', reportsController.exportReport);

module.exports = router;
