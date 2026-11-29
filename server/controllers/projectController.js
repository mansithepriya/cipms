const db = require('../config/db');
const { logActivity } = require('../services/activityService');
const { recalculateProjectProgress } = require('../services/progressService');

// GET /api/projects
async function getAllProjects(req, res, next) {
  try {
    const { domain, status, search, my_projects } = req.query;
    const userId = req.user ? req.user.id : null;
    const userRole = req.user ? req.user.role : null;

    let sql = `
      SELECT 
        p.*,
        u_leader.name AS leader_name,
        u_leader.email AS leader_email,
        u_faculty.name AS faculty_name,
        (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id) AS member_count,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) AS total_tasks,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'Completed') AS completed_tasks
      FROM projects p
      LEFT JOIN users u_leader ON p.leader_id = u_leader.id
      LEFT JOIN users u_faculty ON p.faculty_id = u_faculty.id
      WHERE 1=1
    `;
    const params = [];

    // Filter by my_projects if requested
    if (my_projects === 'true' && userId) {
      sql += ` AND (
        p.leader_id = ? 
        OR EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = ?)
        OR (p.faculty_id = ? AND ? = 'faculty')
      )`;
      params.push(userId, userId, userId, userRole);
    } else if (userRole !== 'admin' && userRole !== 'faculty') {
      // Non-privileged users only see public projects or projects they belong to
      if (userId) {
        sql += ` AND (
          p.visibility = 'public' 
          OR p.leader_id = ? 
          OR EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = ?)
        )`;
        params.push(userId, userId);
      } else {
        sql += ` AND p.visibility = 'public'`;
      }
    }

    if (domain) {
      sql += ` AND p.domain = ?`;
      params.push(domain);
    }

    if (status) {
      sql += ` AND p.status = ?`;
      params.push(status);
    }

    if (search) {
      sql += ` AND (p.title LIKE ? OR p.description LIKE ? OR p.tech_stack LIKE ?)`;
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    sql += ` ORDER BY p.updated_at DESC`;

    const [projects] = await db.query(sql, params);

    return res.json({
      success: true,
      count: projects.length,
      projects
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/projects/:id
async function getProjectById(req, res, next) {
  try {
    const projectId = req.params.id;

    const [projectRows] = await db.query(
      `SELECT 
        p.*,
        u_leader.name AS leader_name,
        u_leader.email AS leader_email,
        u_faculty.name AS faculty_name,
        u_faculty.email AS faculty_email
       FROM projects p
       LEFT JOIN users u_leader ON p.leader_id = u_leader.id
       LEFT JOIN users u_faculty ON p.faculty_id = u_faculty.id
       WHERE p.id = ?`,
      [projectId]
    );

    if (projectRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.'
      });
    }

    const project = projectRows[0];

    // Fetch team members
    const [members] = await db.query(
      `SELECT pm.id, pm.user_id, u.name, u.email, u.role, u.department, u.academic_year, pm.project_role, pm.joined_at
       FROM project_members pm
       JOIN users u ON pm.user_id = u.id
       WHERE pm.project_id = ?
       ORDER BY pm.joined_at ASC`,
      [projectId]
    );

    // Fetch tasks
    const [tasks] = await db.query(
      `SELECT t.*, u_assign.name AS assignee_name, u_creator.name AS creator_name
       FROM tasks t
       LEFT JOIN users u_assign ON t.assigned_to = u_assign.id
       LEFT JOIN users u_creator ON t.created_by = u_creator.id
       WHERE t.project_id = ?
       ORDER BY t.due_date ASC`,
      [projectId]
    );

    // Fetch milestones
    const [milestones] = await db.query(
      `SELECT * FROM milestones WHERE project_id = ? ORDER BY target_date ASC`,
      [projectId]
    );

    // Fetch faculty reviews
    const [reviews] = await db.query(
      `SELECT fr.*, u.name AS faculty_name, u.email AS faculty_email
       FROM faculty_reviews fr
       JOIN users u ON fr.faculty_id = u.id
       WHERE fr.project_id = ?
       ORDER BY fr.review_date DESC, fr.created_at DESC`,
      [projectId]
    );

    // Fetch activity logs
    const [activities] = await db.query(
      `SELECT al.*, u.name AS user_name
       FROM activity_logs al
       JOIN users u ON al.user_id = u.id
       WHERE al.project_id = ?
       ORDER BY al.created_at DESC
       LIMIT 20`,
      [projectId]
    );

    return res.json({
      success: true,
      project: {
        ...project,
        members,
        tasks,
        milestones,
        reviews,
        activities
      }
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/projects
async function createProject(req, res, next) {
  try {
    const {
      title,
      description,
      problem_statement,
      domain,
      objectives,
      tech_stack,
      start_date,
      end_date,
      faculty_id,
      max_team_size,
      visibility
    } = req.body;

    // Validation
    if (!title || !description || !problem_statement || !domain || !objectives || !tech_stack || !start_date || !end_date) {
      return res.status(400).json({
        success: false,
        message: 'All core project fields are required.'
      });
    }

    if (new Date(end_date) <= new Date(start_date)) {
      return res.status(400).json({
        success: false,
        message: 'Expected completion date must be after the project start date.'
      });
    }

    const leaderId = req.user.id;
    const teamSize = parseInt(max_team_size || 4, 10);
    const projVisibility = visibility === 'private' ? 'private' : 'public';
    const assignedFaculty = faculty_id ? parseInt(faculty_id, 10) : null;

    let conn;
    let projectId;
    try {
      conn = await db.getConnection();
      await conn.beginTransaction();

      const [result] = await conn.query(
        `INSERT INTO projects (
          title, description, problem_statement, domain, objectives, 
          tech_stack, start_date, end_date, leader_id, faculty_id, 
          max_team_size, visibility, status, progress_percentage
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'in_progress', 0)`,
        [
          title.trim(),
          description.trim(),
          problem_statement.trim(),
          domain.trim(),
          objectives.trim(),
          tech_stack.trim(),
          start_date,
          end_date,
          leaderId,
          assignedFaculty,
          teamSize,
          projVisibility
        ]
      );

      projectId = result.insertId;

      // Automatically add leader to project_members
      await conn.query(
        `INSERT INTO project_members (project_id, user_id, project_role) VALUES (?, ?, 'Project Leader')`,
        [projectId, leaderId]
      );

      await conn.commit();
    } catch (txErr) {
      if (conn) await conn.rollback();
      throw txErr;
    } finally {
      if (conn) conn.release();
    }

    await logActivity(projectId, leaderId, 'PROJECT_CREATED', `Project "${title}" created by ${req.user.name}`);

    return res.status(201).json({
      success: true,
      message: 'Project created successfully!',
      projectId
    });
  } catch (err) {
    next(err);
  }
}

// PUT /api/projects/:id
async function updateProject(req, res, next) {
  try {
    const projectId = req.params.id;
    const {
      title,
      description,
      problem_statement,
      domain,
      objectives,
      tech_stack,
      start_date,
      end_date,
      faculty_id,
      max_team_size,
      visibility,
      status
    } = req.body;

    const [existing] = await db.query('SELECT leader_id FROM projects WHERE id = ?', [projectId]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    // Authorization: Only leader or admin can edit
    if (req.user.role !== 'admin' && existing[0].leader_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only the project leader or administrator can update this project.'
      });
    }

    if (start_date && end_date && new Date(end_date) <= new Date(start_date)) {
      return res.status(400).json({
        success: false,
        message: 'Completion date must be after the start date.'
      });
    }

    await db.query(
      `UPDATE projects SET
        title = COALESCE(?, title),
        description = COALESCE(?, description),
        problem_statement = COALESCE(?, problem_statement),
        domain = COALESCE(?, domain),
        objectives = COALESCE(?, objectives),
        tech_stack = COALESCE(?, tech_stack),
        start_date = COALESCE(?, start_date),
        end_date = COALESCE(?, end_date),
        faculty_id = ?,
        max_team_size = COALESCE(?, max_team_size),
        visibility = COALESCE(?, visibility),
        status = COALESCE(?, status)
       WHERE id = ?`,
      [
        title ? title.trim() : null,
        description ? description.trim() : null,
        problem_statement ? problem_statement.trim() : null,
        domain ? domain.trim() : null,
        objectives ? objectives.trim() : null,
        tech_stack ? tech_stack.trim() : null,
        start_date || null,
        end_date || null,
        faculty_id !== undefined ? (faculty_id ? parseInt(faculty_id, 10) : null) : null,
        max_team_size ? parseInt(max_team_size, 10) : null,
        visibility || null,
        status || null,
        projectId
      ]
    );

    await logActivity(projectId, req.user.id, 'PROJECT_UPDATED', `Project details updated by ${req.user.name}`);

    return res.json({
      success: true,
      message: 'Project updated successfully.'
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/projects/:id
async function deleteProject(req, res, next) {
  let conn;
  try {
    const projectId = req.params.id;

    const [existing] = await db.query('SELECT leader_id, title FROM projects WHERE id = ?', [projectId]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    // Only project leader or admin can delete
    if (req.user.role !== 'admin' && existing[0].leader_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only the project leader or administrator can delete this project.'
      });
    }

    conn = await db.getConnection();
    await conn.beginTransaction();

    // Cascade deletion within atomic transaction
    await conn.query('DELETE FROM tasks WHERE project_id = ?', [projectId]);
    await conn.query('DELETE FROM milestones WHERE project_id = ?', [projectId]);
    await conn.query('DELETE FROM faculty_reviews WHERE project_id = ?', [projectId]);
    await conn.query('DELETE FROM project_members WHERE project_id = ?', [projectId]);
    await conn.query('DELETE FROM activity_logs WHERE project_id = ?', [projectId]);
    await conn.query('DELETE FROM projects WHERE id = ?', [projectId]);

    await conn.commit();

    return res.json({
      success: true,
      message: `Project "${existing[0].title}" deleted successfully.`
    });
  } catch (err) {
    if (conn) await conn.rollback();
    next(err);
  } finally {
    if (conn) conn.release();
  }
}

// PATCH /api/projects/:id/transfer-leadership
async function transferLeadership(req, res, next) {
  let conn;
  try {
    const projectId = req.params.id;
    const { new_leader_id } = req.body;

    if (!new_leader_id) {
      return res.status(400).json({ success: false, message: 'New leader user ID is required.' });
    }

    const [projects] = await db.query('SELECT id, title, leader_id FROM projects WHERE id = ?', [projectId]);
    if (projects.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    const project = projects[0];

    // Authorization: only current leader or admin
    if (req.user.role !== 'admin' && project.leader_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only the current project leader or administrator can transfer leadership.'
      });
    }

    const targetLeaderId = parseInt(new_leader_id, 10);
    if (targetLeaderId === project.leader_id) {
      return res.status(400).json({ success: false, message: 'User is already the leader of this project.' });
    }

    // Verify target user is an existing member of the project
    const [targetMember] = await db.query(
      'SELECT pm.user_id, u.name, u.email FROM project_members pm JOIN users u ON pm.user_id = u.id WHERE pm.project_id = ? AND pm.user_id = ?',
      [projectId, targetLeaderId]
    );

    if (targetMember.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'New leader must be an existing registered member of this project team.'
      });
    }

    const newLeaderName = targetMember[0].name;
    const oldLeaderId = project.leader_id;

    conn = await db.getConnection();
    await conn.beginTransaction();

    await conn.query('UPDATE projects SET leader_id = ? WHERE id = ?', [targetLeaderId, projectId]);
    await conn.query(
      "UPDATE project_members SET project_role = 'Project Leader' WHERE project_id = ? AND user_id = ?",
      [projectId, targetLeaderId]
    );
    await conn.query(
      "UPDATE project_members SET project_role = 'Core Developer' WHERE project_id = ? AND user_id = ?",
      [projectId, oldLeaderId]
    );

    await conn.commit();

    await logActivity(
      projectId,
      req.user.id,
      'LEADERSHIP_TRANSFERRED',
      `Project leadership transferred to ${newLeaderName} by ${req.user.name}`
    );

    return res.json({
      success: true,
      message: `Project leadership successfully transferred to ${newLeaderName}.`
    });
  } catch (err) {
    if (conn) await conn.rollback();
    next(err);
  } finally {
    if (conn) conn.release();
  }
}

module.exports = {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  transferLeadership
};
