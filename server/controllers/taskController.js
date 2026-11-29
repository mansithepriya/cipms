const db = require('../config/db');
const { recalculateProjectProgress } = require('../services/progressService');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');

// GET /api/tasks
async function getTasks(req, res, next) {
  try {
    const { project_id, status, priority, assigned_to, my_tasks, search, overdue, sort_by, sort_order } = req.query;
    const userId = req.user ? req.user.id : null;

    let sql = `
      SELECT 
        t.*,
        p.title AS project_title,
        p.leader_id AS project_leader_id,
        u_assign.name AS assignee_name,
        u_assign.email AS assignee_email,
        u_create.name AS creator_name,
        CASE 
          WHEN t.status != 'Completed' AND t.due_date < date('now') THEN 1 
          ELSE 0 
        END AS is_overdue
      FROM tasks t
      JOIN projects p ON t.project_id = p.id
      LEFT JOIN users u_assign ON t.assigned_to = u_assign.id
      LEFT JOIN users u_create ON t.created_by = u_create.id
      WHERE 1=1
    `;
    const params = [];

    if (my_tasks === 'true' && userId) {
      sql += ` AND t.assigned_to = ?`;
      params.push(userId);
    }

    if (project_id) {
      sql += ` AND t.project_id = ?`;
      params.push(project_id);
    }

    if (status) {
      sql += ` AND t.status = ?`;
      params.push(status);
    }

    if (priority) {
      sql += ` AND t.priority = ?`;
      params.push(priority);
    }

    if (assigned_to) {
      sql += ` AND t.assigned_to = ?`;
      params.push(assigned_to);
    }

    if (overdue === 'true') {
      sql += ` AND t.status != 'Completed' AND t.due_date < date('now')`;
    }

    if (search) {
      sql += ` AND (t.title LIKE ? OR t.description LIKE ?)`;
      const term = `%${search}%`;
      params.push(term, term);
    }

    let orderBy = 't.due_date ASC';
    const direction = (sort_order || '').toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
    if (sort_by === 'due_date') {
      orderBy = `t.due_date ${direction}`;
    } else if (sort_by === 'priority') {
      orderBy = `CASE t.priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 WHEN 'Low' THEN 3 ELSE 4 END ${direction}`;
    } else if (sort_by === 'status') {
      orderBy = `t.status ${direction}`;
    } else if (sort_by === 'created_at') {
      orderBy = `t.created_at ${direction}`;
    } else if (sort_by === 'title') {
      orderBy = `t.title ${direction}`;
    } else {
      orderBy = `t.due_date ${direction}`;
    }

    sql += ` ORDER BY ${orderBy}`;

    const [tasks] = await db.query(sql, params);

    return res.json({
      success: true,
      count: tasks.length,
      tasks
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/tasks/:id
async function getTaskById(req, res, next) {
  try {
    const taskId = req.params.id;

    const [rows] = await db.query(
      `SELECT 
        t.*,
        p.title AS project_title,
        p.description AS project_description,
        p.domain AS project_domain,
        p.status AS project_status,
        p.progress_percentage AS project_progress,
        p.leader_id AS project_leader_id,
        u_assign.name AS assignee_name,
        u_assign.email AS assignee_email,
        u_assign.role AS assignee_role,
        u_create.name AS creator_name,
        u_create.email AS creator_email,
        CASE 
          WHEN t.status != 'Completed' AND t.due_date < date('now') THEN 1 
          ELSE 0 
        END AS is_overdue
       FROM tasks t
       JOIN projects p ON t.project_id = p.id
       LEFT JOIN users u_assign ON t.assigned_to = u_assign.id
       LEFT JOIN users u_create ON t.created_by = u_create.id
       WHERE t.id = ?`,
      [taskId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const task = rows[0];

    // Fetch related activities for this task
    const [activities] = await db.query(
      `SELECT al.*, u.name as user_name
       FROM activity_logs al
       JOIN users u ON al.user_id = u.id
       WHERE al.project_id = ? AND (al.details LIKE ? OR al.action LIKE '%TASK%')
       ORDER BY al.created_at DESC
       LIMIT 10`,
      [task.project_id, `%${task.title}%`]
    );

    return res.json({
      success: true,
      task: {
        ...task,
        activities
      }
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/tasks
async function createTask(req, res, next) {
  try {
    const {
      project_id,
      title,
      description,
      assigned_to,
      priority = 'Medium',
      start_date,
      due_date,
      status = 'Pending'
    } = req.body;

    if (!project_id || !title || !assigned_to || !due_date) {
      return res.status(400).json({
        success: false,
        message: 'Project, title, assigned team member, and due date are required.'
      });
    }

    // Verify project exists
    const [projects] = await db.query('SELECT id, title, leader_id FROM projects WHERE id = ?', [project_id]);
    if (projects.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    const project = projects[0];

    // Authorization: only leader or admin
    if (req.user.role !== 'admin' && project.leader_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only the project leader or administrator can create and assign tasks.'
      });
    }

    // Verify assigned user is a member of the project team
    const [membership] = await db.query(
      'SELECT id FROM project_members WHERE project_id = ? AND user_id = ?',
      [project_id, assigned_to]
    );

    if (membership.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'The assigned user must be an active member of this project team.'
      });
    }

    const completedAt = status === 'Completed' ? new Date().toISOString() : null;

    const [result] = await db.query(
      `INSERT INTO tasks (
        project_id, title, description, assigned_to, priority, 
        status, start_date, due_date, completed_at, created_by
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        project_id,
        title.trim(),
        description ? description.trim() : null,
        assigned_to,
        priority,
        status,
        start_date || null,
        due_date,
        completedAt,
        req.user.id
      ]
    );

    const taskId = result.insertId;

    // Recalculate progress
    const progressData = await recalculateProjectProgress(project_id);

    // Notify assigned member
    await createNotification(
      assigned_to,
      'New Task Assigned',
      `You have been assigned the task "${title}" in project "${project.title}".`,
      'task',
      `/tasks`
    );

    await logActivity(
      project_id,
      req.user.id,
      'TASK_CREATED',
      `Task "${title}" created and assigned to member #${assigned_to}`
    );

    return res.status(201).json({
      success: true,
      message: 'Task created successfully.',
      taskId,
      projectProgress: progressData.progressPercentage
    });
  } catch (err) {
    next(err);
  }
}

// PUT /api/tasks/:id
async function updateTask(req, res, next) {
  try {
    const taskId = req.params.id;
    const { title, description, assigned_to, priority, status, start_date, due_date } = req.body;

    const [existing] = await db.query(
      `SELECT t.*, p.leader_id, p.title as project_title 
       FROM tasks t 
       JOIN projects p ON t.project_id = p.id 
       WHERE t.id = ?`,
      [taskId]
    );

    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const task = existing[0];

    // Authorization: Leader, Admin, or Assignee
    const isLeader = task.leader_id === req.user.id;
    const isAdmin = req.user.role === 'admin';
    const isAssignee = task.assigned_to === req.user.id;

    if (!isLeader && !isAdmin && !isAssignee) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to edit this task.'
      });
    }

    // Non-leaders/non-admins can only change status
    if (!isLeader && !isAdmin && (title || assigned_to || priority || due_date)) {
      return res.status(403).json({
        success: false,
        message: 'Only the project leader or administrator can modify task assignment and metadata.'
      });
    }

    // If changing assignee, verify membership
    if (assigned_to && assigned_to !== task.assigned_to) {
      const [membership] = await db.query(
        'SELECT id FROM project_members WHERE project_id = ? AND user_id = ?',
        [task.project_id, assigned_to]
      );
      if (membership.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'The assigned user must be a member of the project team.'
        });
      }
    }

    const newStatus = status || task.status;
    let completedAt = task.completed_at;
    if (newStatus === 'Completed' && task.status !== 'Completed') {
      completedAt = new Date().toISOString();
    } else if (newStatus !== 'Completed') {
      completedAt = null;
    }

    await db.query(
      `UPDATE tasks SET
        title = COALESCE(?, title),
        description = COALESCE(?, description),
        assigned_to = COALESCE(?, assigned_to),
        priority = COALESCE(?, priority),
        status = ?,
        start_date = COALESCE(?, start_date),
        due_date = COALESCE(?, due_date),
        completed_at = ?
       WHERE id = ?`,
      [
        title ? title.trim() : null,
        description ? description.trim() : null,
        assigned_to || null,
        priority || null,
        newStatus,
        start_date || null,
        due_date || null,
        completedAt,
        taskId
      ]
    );

    const progressData = await recalculateProjectProgress(task.project_id);

    return res.json({
      success: true,
      message: 'Task updated successfully.',
      projectProgress: progressData.progressPercentage
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/tasks/:id/status
async function updateTaskStatus(req, res, next) {
  try {
    const taskId = req.params.id;
    const { status } = req.body;

    const validStatuses = ['Pending', 'In Progress', 'Completed'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${validStatuses.join(', ')}`
      });
    }

    const [existing] = await db.query(
      `SELECT t.*, p.leader_id, p.title as project_title, u.name as assignee_name
       FROM tasks t 
       JOIN projects p ON t.project_id = p.id
       JOIN users u ON t.assigned_to = u.id
       WHERE t.id = ?`,
      [taskId]
    );

    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const task = existing[0];

    // Authorization: Assignee, Leader, or Admin
    const isAssignee = task.assigned_to === req.user.id;
    const isLeader = task.leader_id === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isAssignee && !isLeader && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update the status of this task.'
      });
    }

    const completedAt = status === 'Completed' ? new Date().toISOString() : null;

    await db.query(
      'UPDATE tasks SET status = ?, completed_at = ? WHERE id = ?',
      [status, completedAt, taskId]
    );

    // Auto-recalculate progress
    const progressData = await recalculateProjectProgress(task.project_id);

    await logActivity(
      task.project_id,
      req.user.id,
      'TASK_STATUS_CHANGED',
      `Task "${task.title}" status changed to "${status}" by ${req.user.name}`
    );

    // If completed and updated by assignee, notify leader
    if (status === 'Completed' && task.leader_id !== req.user.id) {
      await createNotification(
        task.leader_id,
        'Task Completed',
        `${req.user.name} completed the task "${task.title}" in "${task.project_title}".`,
        'task',
        `/projects/${task.project_id}`
      );
    }

    return res.json({
      success: true,
      message: `Task status updated to ${status}.`,
      status,
      projectProgress: progressData.progressPercentage
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/tasks/:id
async function deleteTask(req, res, next) {
  try {
    const taskId = req.params.id;

    const [existing] = await db.query(
      `SELECT t.*, p.leader_id FROM tasks t JOIN projects p ON t.project_id = p.id WHERE t.id = ?`,
      [taskId]
    );

    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const task = existing[0];

    // Authorization: only leader or admin
    if (req.user.role !== 'admin' && task.leader_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only the project leader or administrator can delete tasks.'
      });
    }

    await db.query('DELETE FROM tasks WHERE id = ?', [taskId]);

    // Recalculate progress after deletion
    const progressData = await recalculateProjectProgress(task.project_id);

    await logActivity(
      task.project_id,
      req.user.id,
      'TASK_DELETED',
      `Task "${task.title}" was deleted by ${req.user.name}`
    );

    return res.json({
      success: true,
      message: 'Task deleted successfully.',
      projectProgress: progressData.progressPercentage
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask
};
