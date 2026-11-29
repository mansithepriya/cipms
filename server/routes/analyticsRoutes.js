const express = require('express');
const router = express.Router();
const {
  getDashboardMetrics,
  getProjectAnalytics,
  getTaskAnalytics,
  exportProjectsCSV,
  exportTasksCSV
} = require('../controllers/analyticsController');
const { authenticate } = require('../middleware/auth');

router.get('/dashboard', authenticate, getDashboardMetrics);
router.get('/projects', authenticate, getProjectAnalytics);
router.get('/tasks', authenticate, getTaskAnalytics);
router.get('/export/projects', authenticate, exportProjectsCSV);
router.get('/export/tasks', authenticate, exportTasksCSV);

module.exports = router;
