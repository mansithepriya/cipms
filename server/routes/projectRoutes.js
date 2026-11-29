const express = require('express');
const router = express.Router();
const {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  transferLeadership
} = require('../controllers/projectController');
const {
  getProjectMembers,
  addProjectMember,
  removeProjectMember,
  updateProjectMemberRole
} = require('../controllers/teamController');
const {
  getProjectMilestones,
  createMilestone
} = require('../controllers/milestoneController');
const {
  getProjectReviews,
  submitFacultyReview
} = require('../controllers/reviewController');
const { authenticate, authorize } = require('../middleware/auth');

// Optional auth for project listing (public projects visible without login)
router.get('/', (req, res, next) => {
  const token = (req.cookies && req.cookies.token) || 
                (req.headers.authorization && req.headers.authorization.startsWith('Bearer ') && req.headers.authorization.split(' ')[1]);
  if (token) {
    return authenticate(req, res, next);
  }
  next();
}, getAllProjects);

router.get('/:id', (req, res, next) => {
  const token = (req.cookies && req.cookies.token) || 
                (req.headers.authorization && req.headers.authorization.startsWith('Bearer ') && req.headers.authorization.split(' ')[1]);
  if (token) {
    return authenticate(req, res, next);
  }
  next();
}, getProjectById);

router.post('/', authenticate, createProject);
router.put('/:id', authenticate, updateProject);
router.delete('/:id', authenticate, deleteProject);

// Leadership transfer
router.patch('/:id/transfer-leadership', authenticate, transferLeadership);

// Project Team Members Sub-routes
router.get('/:id/members', authenticate, getProjectMembers);
router.post('/:id/members', authenticate, addProjectMember);
router.delete('/:id/members/:userId', authenticate, removeProjectMember);
router.patch('/:id/members/:userId/role', authenticate, updateProjectMemberRole);

// Project Milestones Sub-routes
router.get('/:id/milestones', authenticate, getProjectMilestones);
router.post('/:id/milestones', authenticate, createMilestone);

// Project Faculty Reviews Sub-routes
router.get('/:id/reviews', authenticate, getProjectReviews);
router.post('/:id/reviews', authenticate, authorize('faculty', 'admin'), submitFacultyReview);

module.exports = router;

