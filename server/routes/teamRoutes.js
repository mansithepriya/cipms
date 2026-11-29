const express = require('express');
const router = express.Router();
const {
  getProjectMembers,
  addProjectMember,
  removeProjectMember,
  getUserTeams
} = require('../controllers/teamController');
const { authenticate } = require('../middleware/auth');

// Team overview for current user
router.get('/', authenticate, getUserTeams);

// Project member sub-routes
router.get('/project/:id', authenticate, getProjectMembers);
router.post('/project/:id', authenticate, addProjectMember);
router.delete('/project/:id/:userId', authenticate, removeProjectMember);

module.exports = router;
