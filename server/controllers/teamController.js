const db = require('../config/db');
const { logActivity } = require('../services/activityService');
const { createNotification } = require('../services/notificationService');

// GET /api/projects/:id/members
async function getProjectMembers(req, res, next) {
  try {
    const projectId = req.params.id;

    const [members] = await db.query(
      `SELECT pm.id, pm.project_id, pm.user_id, pm.project_role, pm.joined_at,
              u.name, u.email, u.role, u.department, u.academic_year
       FROM project_members pm
       JOIN users u ON pm.user_id = u.id
       WHERE pm.project_id = ?
       ORDER BY pm.joined_at ASC`,
      [projectId]
    );

    return res.json({
      success: true,
      members
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/projects/:id/members
async function addProjectMember(req, res, next) {
  try {
    const projectId = req.params.id;
    const { user_id, email, project_role } = req.body;

    const [projects] = await db.query(
      'SELECT id, title, leader_id, max_team_size FROM projects WHERE id = ?',
      [projectId]
    );

    if (projects.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const project = projects[0];

    // Authorization: only leader or admin
    if (req.user.role !== 'admin' && project.leader_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only the project leader or administrator can add team members.'
      });
    }

    // Resolve user by id or email
    let targetUserId = user_id;
    if (!targetUserId && email) {
      const [uRows] = await db.query('SELECT id, name, status FROM users WHERE email = ?', [email.toLowerCase().trim()]);
      if (uRows.length === 0) {
        return res.status(404).json({ success: false, message: 'User with this email not found.' });
      }
      targetUserId = uRows[0].id;
    }

    if (!targetUserId) {
      return res.status(400).json({ success: false, message: 'User ID or email is required.' });
    }

    // Verify user exists and is active
    const [targetUserRows] = await db.query('SELECT id, name, email, status FROM users WHERE id = ?', [targetUserId]);
    if (targetUserRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Target user not found.' });
    }
    const targetUser = targetUserRows[0];
    if (targetUser.status === 'inactive') {
      return res.status(400).json({ success: false, message: 'Cannot add deactivated user to project.' });
    }

    // Prevent duplicate membership
    const [existingMember] = await db.query(
      'SELECT id FROM project_members WHERE project_id = ? AND user_id = ?',
      [projectId, targetUserId]
    );

    if (existingMember.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'User is already a member of this project team.'
      });
    }

    // Enforce maximum team size
    const [memberCountRows] = await db.query(
      'SELECT COUNT(*) as current_count FROM project_members WHERE project_id = ?',
      [projectId]
    );
    const currentCount = parseInt(memberCountRows[0].current_count || 0, 10);

    if (currentCount >= project.max_team_size) {
      return res.status(400).json({
        success: false,
        message: `Cannot add member: Team has reached its maximum configured limit of ${project.max_team_size} members.`
      });
    }

    const assignedRole = project_role ? project_role.trim() : 'Team Member';

    await db.query(
      'INSERT INTO project_members (project_id, user_id, project_role) VALUES (?, ?, ?)',
      [projectId, targetUserId, assignedRole]
    );

    await logActivity(
      projectId,
      req.user.id,
      'MEMBER_ADDED',
      `${req.user.name} added ${targetUser.name} as "${assignedRole}"`
    );

    await createNotification(
      targetUserId,
      'Added to Project Team',
      `You have been added to the team for "${project.title}" as ${assignedRole}.`,
      'team',
      `/projects/${projectId}`
    );

    return res.status(201).json({
      success: true,
      message: `${targetUser.name} added to the team successfully.`
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/projects/:id/members/:userId
async function removeProjectMember(req, res, next) {
  try {
    const projectId = req.params.id;
    const targetUserId = parseInt(req.params.userId, 10);

    const [projects] = await db.query('SELECT leader_id, title FROM projects WHERE id = ?', [projectId]);
    if (projects.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    const project = projects[0];

    // Authorization: only leader or admin
    if (req.user.role !== 'admin' && project.leader_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only the project leader or administrator can remove team members.'
      });
    }

    // Prevent removing the project leader
    if (targetUserId === project.leader_id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot remove the project leader from the team. Ownership must be transferred first.'
      });
    }

    const [memberRows] = await db.query(
      'SELECT u.name FROM project_members pm JOIN users u ON pm.user_id = u.id WHERE pm.project_id = ? AND pm.user_id = ?',
      [projectId, targetUserId]
    );

    if (memberRows.length === 0) {
      return res.status(404).json({ success: false, message: 'User is not a member of this project.' });
    }

    const memberName = memberRows[0].name;

    await db.query(
      'DELETE FROM project_members WHERE project_id = ? AND user_id = ?',
      [projectId, targetUserId]
    );

    await logActivity(
      projectId,
      req.user.id,
      'MEMBER_REMOVED',
      `${req.user.name} removed ${memberName} from the project team`
    );

    await createNotification(
      targetUserId,
      'Removed from Project Team',
      `You were removed from the project "${project.title}".`,
      'team',
      '/projects'
    );

    return res.json({
      success: true,
      message: `${memberName} removed from project team.`
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/teams - Teams overview for the current user
async function getUserTeams(req, res, next) {
  try {
    const userId = req.user.id;

    // Get all projects where user is leader or member
    const [projects] = await db.query(
      `SELECT DISTINCT p.id, p.title, p.domain, p.leader_id, p.max_team_size, p.status, p.progress_percentage,
              u_lead.name AS leader_name
       FROM projects p
       JOIN users u_lead ON p.leader_id = u_lead.id
       LEFT JOIN project_members pm ON p.id = pm.project_id
       WHERE p.leader_id = ? OR pm.user_id = ?
       ORDER BY p.updated_at DESC`,
      [userId, userId]
    );

    // Populate members for each project
    const teamsWithMembers = await Promise.all(
      projects.map(async (p) => {
        const [members] = await db.query(
          `SELECT pm.user_id, pm.project_role, pm.joined_at,
                  u.name, u.email, u.department, u.academic_year,
                  (SELECT COUNT(*) FROM tasks t WHERE t.project_id = ? AND t.assigned_to = u.id) as assigned_tasks,
                  (SELECT COUNT(*) FROM tasks t WHERE t.project_id = ? AND t.assigned_to = u.id AND t.status = 'Completed') as completed_tasks
           FROM project_members pm
           JOIN users u ON pm.user_id = u.id
           WHERE pm.project_id = ?
           ORDER BY pm.joined_at ASC`,
          [p.id, p.id, p.id]
        );

        return {
          ...p,
          isLeader: p.leader_id === userId,
          members
        };
      })
    );

    return res.json({
      success: true,
      teams: teamsWithMembers
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/projects/:id/members/:userId/role
async function updateProjectMemberRole(req, res, next) {
  try {
    const projectId = req.params.id;
    const targetUserId = parseInt(req.params.userId, 10);
    const { project_role } = req.body;

    if (!project_role || !project_role.trim()) {
      return res.status(400).json({ success: false, message: 'Project role / responsibility is required.' });
    }

    const [projects] = await db.query('SELECT leader_id, title FROM projects WHERE id = ?', [projectId]);
    if (projects.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    const project = projects[0];

    // Authorization: only leader or admin
    if (req.user.role !== 'admin' && project.leader_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only the project leader or administrator can update member roles.'
      });
    }

    const [memberRows] = await db.query(
      'SELECT u.name FROM project_members pm JOIN users u ON pm.user_id = u.id WHERE pm.project_id = ? AND pm.user_id = ?',
      [projectId, targetUserId]
    );

    if (memberRows.length === 0) {
      return res.status(404).json({ success: false, message: 'User is not a member of this project.' });
    }

    const memberName = memberRows[0].name;
    const newRole = project_role.trim();

    await db.query(
      'UPDATE project_members SET project_role = ? WHERE project_id = ? AND user_id = ?',
      [newRole, projectId, targetUserId]
    );

    await logActivity(
      projectId,
      req.user.id,
      'MEMBER_ROLE_UPDATED',
      `${req.user.name} updated ${memberName}'s role to "${newRole}"`
    );

    return res.json({
      success: true,
      message: `Updated ${memberName}'s role to "${newRole}".`
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProjectMembers,
  addProjectMember,
  removeProjectMember,
  updateProjectMemberRole,
  getUserTeams
};
