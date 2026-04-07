// routes/dashboardRoutes.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { getStats, getAnalytics, getSuggestions } = require('../controllers/dashboardController');

router.use(protect);
router.get('/stats', getStats);
router.get('/analytics', getAnalytics);
router.get('/suggestions', getSuggestions);

module.exports = router;
