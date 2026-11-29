const express = require('express');
const router = express.Router();
const {
  getProjectReviews,
  getAllFacultyReviews,
  submitFacultyReview
} = require('../controllers/reviewController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, getAllFacultyReviews);
router.get('/project/:id', authenticate, getProjectReviews);
router.post('/project/:id', authenticate, authorize('faculty', 'admin'), submitFacultyReview);

module.exports = router;
