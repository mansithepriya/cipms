const db = require('../config/db');
const { logActivity } = require('../services/activityService');
const { notifyProjectTeam } = require('../services/notificationService');

// GET /api/projects/:id/milestones
async function getProjectMilestones(req, res, next) {
  try {
    const projectId = req.params.id;
    const [milestones] = await db.query(
      'SELECT * FROM milestones WHERE project_id = ? ORDER BY target_date ASC',
      [projectId]
    );

    return res.json({
      success: true,
      milestones
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/projects/:id/milestones
async function createMilestone(req, res, next) {
  try {
    const projectId = req.params.id;
    const { title, description, target_date, status = 'Upcoming' } = req.body;

    if (!title || !target_date) {
      return res.status(400).json({
        success: false,
        message: 'Milestone title and target date are required.'
      });
    }

    const [projects] = await db.query('SELECT leader_id, title FROM projects WHERE id = ?', [projectId]);
    if (projects.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    const project = projects[0];

    // Authorization: Leader or Admin
    if (req.user.role !== 'admin' && project.leader_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only the project leader or administrator can create milestones.'
      });
    }

    const completionDate = status === 'Completed' ? new Date().toISOString().split('T')[0] : null;

    const [result] = await db.query(
      `INSERT INTO milestones (project_id, title, description, target_date, status, completion_date) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [projectId, title.trim(), description ? description.trim() : null, target_date, status, completionDate]
    );

    await logActivity(
      projectId,
      req.user.id,
      'MILESTONE_CREATED',
      `Milestone "${title}" added by ${req.user.name}`
    );

    return res.status(201).json({
      success: true,
      message: 'Milestone created successfully.',
      milestoneId: result.insertId
    });
  } catch (err) {
    next(err);
  }
}

// PUT /api/milestones/:id
async function updateMilestone(req, res, next) {
  try {
    const milestoneId = req.params.id;
    const { title, description, target_date, status, completion_date } = req.body;

    const [existing] = await db.query(
      `SELECT m.*, p.leader_id, p.title as project_title 
       FROM milestones m 
       JOIN projects p ON m.project_id = p.id 
       WHERE m.id = ?`,
      [milestoneId]
    );

    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Milestone not found.' });
    }

    const milestone = existing[0];

    if (req.user.role !== 'admin' && milestone.leader_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only the project leader or administrator can update milestones.'
      });
    }

    const newStatus = status || milestone.status;
    let newCompDate = completion_date;
    if (newStatus === 'Completed' && !newCompDate) {
      newCompDate = new Date().toISOString().split('T')[0];
    } else if (newStatus !== 'Completed') {
      newCompDate = null;
    }

    await db.query(
      `UPDATE milestones SET
        title = COALESCE(?, title),
        description = COALESCE(?, description),
        target_date = COALESCE(?, target_date),
        status = ?,
        completion_date = ?
       WHERE id = ?`,
      [
        title ? title.trim() : null,
        description ? description.trim() : null,
        target_date || null,
        newStatus,
        newCompDate,
        milestoneId
      ]
    );

    // If milestone completed, notify team
    if (newStatus === 'Completed' && milestone.status !== 'Completed') {
      await notifyProjectTeam(
        milestone.project_id,
        'Milestone Completed',
        `Milestone "${milestone.title}" has been achieved in "${milestone.project_title}"!`,
        'milestone',
        `/projects/${milestone.project_id}`
      );
    }

    await logActivity(
      milestone.project_id,
      req.user.id,
      'MILESTONE_UPDATED',
      `Milestone "${milestone.title}" status changed to ${newStatus}`
    );

    return res.json({
      success: true,
      message: 'Milestone updated successfully.'
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/milestones/:id
async function deleteMilestone(req, res, next) {
  try {
    const milestoneId = req.params.id;

    const [existing] = await db.query(
      `SELECT m.*, p.leader_id FROM milestones m JOIN projects p ON m.project_id = p.id WHERE m.id = ?`,
      [milestoneId]
    );

    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Milestone not found.' });
    }

    const milestone = existing[0];

    if (req.user.role !== 'admin' && milestone.leader_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only the project leader or administrator can delete milestones.'
      });
    }

    await db.query('DELETE FROM milestones WHERE id = ?', [milestoneId]);

    await logActivity(
      milestone.project_id,
      req.user.id,
      'MILESTONE_DELETED',
      `Milestone "${milestone.title}" deleted by ${req.user.name}`
    );

    return res.json({
      success: true,
      message: 'Milestone deleted successfully.'
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProjectMilestones,
  createMilestone,
  updateMilestone,
  deleteMilestone
};
