const express = require('express');
const { authenticate } = require('../middleware/auth');
const dashboardController = require('../controllers/dashboardController');

const router = express.Router();

router.use(authenticate);
router.get('/summary', dashboardController.getSummary);
router.get('/trends', dashboardController.getTrends);
router.get('/categories', dashboardController.getCategories);

module.exports = router;
