const express = require('express');
const router = express.Router();
const {
  getProjectMilestones,
  createMilestone,
  updateMilestone,
  deleteMilestone
} = require('../controllers/milestoneController');
const { authenticate } = require('../middleware/auth');

router.get('/project/:id', authenticate, getProjectMilestones);
router.post('/project/:id', authenticate, createMilestone);
router.put('/:id', authenticate, updateMilestone);
router.delete('/:id', authenticate, deleteMilestone);

module.exports = router;
