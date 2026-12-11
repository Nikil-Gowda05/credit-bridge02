const express = require('express');
const { authenticate } = require('../middleware/auth');
const profileController = require('../controllers/profileController');

const router = express.Router();

router.use(authenticate);
router.get('/', profileController.getProfile);
router.put('/', profileController.updateProfile);

module.exports = router;
