const express = require('express');
const router = express.Router();
const AnalyticsController = require('../controllers/analyticsController');

// Dashboard overview
router.get('/overview', AnalyticsController.getOverview);

// Processing timeline
router.get('/timeline', AnalyticsController.getTimeline);

// Recent entities
router.get('/recent-entities', AnalyticsController.getRecentEntities);

module.exports = router;
