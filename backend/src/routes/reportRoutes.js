const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const auth = require('../middleware/auth');

router.use(auth);

router.get('/dashboard', reportController.getDashboardSummary);
router.get('/timeline', reportController.getReportData);

module.exports = router;
