const db = require('../config/db');

// GET /api/analytics/dashboard - Role-tailored dashboard metrics computed from database
async function getDashboardMetrics(req, res, next) {
  try {
    const user = req.user;
    const userId = user.id;
    const role = user.role;

    // Platform-wide counts (always useful)
    const [projectCounts] = await db.query(
      `SELECT 
        COUNT(*) as total_projects,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as active_projects,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_projects,
        SUM(CASE WHEN status = 'under_review' OR status = 'revision_required' THEN 1 ELSE 0 END) as pending_review_projects
       FROM projects`
    );

    const [taskCounts] = await db.query(
      `SELECT 
        COUNT(*) as total_tasks,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed_tasks,
        SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending_tasks,
        SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) as in_progress_tasks,
        SUM(CASE WHEN status != 'Completed' AND due_date < date('now') THEN 1 ELSE 0 END) as overdue_tasks
       FROM tasks`
    );

    const [userCounts] = await db.query(
      `SELECT 
        COUNT(*) as total_users,
        SUM(CASE WHEN role = 'student' THEN 1 ELSE 0 END) as total_students,
        SUM(CASE WHEN role = 'faculty' THEN 1 ELSE 0 END) as total_faculty,
        SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) as total_admins
       FROM users WHERE status = 'active'`
    );

    // Domain distribution
    const [domainStats] = await db.query(
      `SELECT domain, COUNT(*) as count, AVG(progress_percentage) as avg_progress 
       FROM projects 
       GROUP BY domain 
       ORDER BY count DESC`
    );

    // Status distribution
    const [statusStats] = await db.query(
      `SELECT status, COUNT(*) as count FROM projects GROUP BY status`
    );

    // Recent activity feed
    const [recentActivities] = await db.query(
      `SELECT al.*, u.name as user_name, p.title as project_title
       FROM activity_logs al
       JOIN users u ON al.user_id = u.id
       LEFT JOIN projects p ON al.project_id = p.id
       ORDER BY al.created_at DESC
       LIMIT 10`
    );

    // Role-specific computations:
    let roleSpecific = {};

    if (role === 'student') {
      // Projects joined by student
      const [studentProjects] = await db.query(
        `SELECT DISTINCT p.id, p.title, p.domain, p.progress_percentage, p.status, p.end_date,
                pm.project_role, u_lead.name as leader_name
         FROM projects p
         JOIN project_members pm ON p.id = pm.project_id
         JOIN users u_lead ON p.leader_id = u_lead.id
         WHERE pm.user_id = ?
         ORDER BY p.updated_at DESC`,
        [userId]
      );

      // Tasks assigned to student
      const [studentTasks] = await db.query(
        `SELECT 
          COUNT(*) as assigned_tasks,
          SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed_tasks,
          SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending_tasks,
          SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) as in_progress_tasks,
          SUM(CASE WHEN status != 'Completed' AND due_date < date('now') THEN 1 ELSE 0 END) as overdue_tasks
         FROM tasks WHERE assigned_to = ?`,
        [userId]
      );

      // Upcoming deadlines for student
      const [upcomingDeadlines] = await db.query(
        `SELECT t.id, t.title, t.due_date, t.priority, t.status, p.title as project_title
         FROM tasks t
         JOIN projects p ON t.project_id = p.id
         WHERE t.assigned_to = ? AND t.status != 'Completed'
         ORDER BY t.due_date ASC
         LIMIT 5`,
        [userId]
      );

      // Weekly task activity (last 7 days)
      const weeklyActivity = [];
      const now = new Date();
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });

        const [compRows] = await db.query(
          "SELECT COUNT(*) as count FROM tasks WHERE assigned_to = ? AND (DATE(completed_at) = ? OR (status = 'Completed' AND due_date = ?))",
          [userId, dateStr, dateStr]
        );
        const [pendingRows] = await db.query(
          "SELECT COUNT(*) as count FROM tasks WHERE assigned_to = ? AND due_date = ? AND status != 'Completed'",
          [userId, dateStr]
        );

        weeklyActivity.push({
          day: dayName,
          date: dateStr,
          completed: parseInt(compRows[0].count || 0, 10),
          pending: parseInt(pendingRows[0].count || 0, 10)
        });
      }

      roleSpecific = {
        myProjects: studentProjects,
        myTaskStats: studentTasks[0],
        upcomingDeadlines,
        weeklyTaskActivity: weeklyActivity
      };
    } else if (role === 'faculty') {
      // Assigned projects for faculty
      const [facultyProjects] = await db.query(
        `SELECT p.id, p.title, p.domain, p.status, p.progress_percentage, p.end_date,
                u_lead.name as leader_name, u_lead.email as leader_email,
                (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) as task_count,
                (SELECT COUNT(*) FROM faculty_reviews fr WHERE fr.project_id = p.id) as review_count
         FROM projects p
         JOIN users u_lead ON p.leader_id = u_lead.id
         WHERE p.faculty_id = ?
         ORDER BY p.updated_at DESC`,
        [userId]
      );

      const [awaitingReviewCount] = await db.query(
        `SELECT COUNT(*) as awaiting 
         FROM projects 
         WHERE faculty_id = ? AND (status = 'under_review' OR status = 'revision_required')`,
        [userId]
      );

      roleSpecific = {
        assignedProjects: facultyProjects,
        awaitingReviewCount: parseInt(awaitingReviewCount[0].awaiting || 0, 10)
      };
    } else if (role === 'admin') {
      // Admin gets high-level platform health
      const [allProjects] = await db.query(
        `SELECT p.id, p.title, p.domain, p.status, p.progress_percentage, p.visibility,
                u_lead.name as leader_name, u_fac.name as faculty_name
         FROM projects p
         JOIN users u_lead ON p.leader_id = u_lead.id
         LEFT JOIN users u_fac ON p.faculty_id = u_fac.id
         ORDER BY p.created_at DESC`
      );

      roleSpecific = {
        allProjects
      };
    }

    // Leader data: projects where user is leader
    const [leaderProjects] = await db.query(
      `SELECT p.id, p.title, p.domain, p.status, p.progress_percentage, p.end_date, p.max_team_size,
              (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id) as member_count,
              (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) as total_tasks,
              (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'Completed') as completed_tasks
       FROM projects p
       WHERE p.leader_id = ?
       ORDER BY p.updated_at DESC`,
      [userId]
    );

    return res.json({
      success: true,
      platform: {
        projects: projectCounts[0],
        tasks: taskCounts[0],
        users: userCounts[0],
        domainStats,
        statusStats,
        recentActivities
      },
      leaderProjects,
      roleSpecific
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/analytics/export/projects (CSV Download)
async function exportProjectsCSV(req, res, next) {
  try {
    const [rows] = await db.query(
      `SELECT 
        p.id, p.title, p.domain, p.status, p.progress_percentage,
        p.start_date, p.end_date, p.max_team_size, p.visibility,
        u_lead.name as leader_name, u_lead.email as leader_email,
        u_fac.name as faculty_name,
        (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id) as member_count,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) as task_count
       FROM projects p
       JOIN users u_lead ON p.leader_id = u_lead.id
       LEFT JOIN users u_fac ON p.faculty_id = u_fac.id
       ORDER BY p.id ASC`
    );

    const headers = [
      'Project ID', 'Title', 'Domain', 'Status', 'Progress %',
      'Start Date', 'End Date', 'Leader Name', 'Leader Email',
      'Faculty Mentor', 'Team Size', 'Task Count', 'Visibility'
    ];

    const csvLines = [headers.join(',')];

    for (const r of rows) {
      const line = [
        r.id,
        `"${(r.title || '').replace(/"/g, '""')}"`,
        `"${(r.domain || '').replace(/"/g, '""')}"`,
        r.status,
        r.progress_percentage,
        r.start_date,
        r.end_date,
        `"${(r.leader_name || '').replace(/"/g, '""')}"`,
        `"${(r.leader_email || '').replace(/"/g, '""')}"`,
        `"${(r.faculty_name || 'Not Assigned').replace(/"/g, '""')}"`,
        r.member_count,
        r.task_count,
        r.visibility
      ];
      csvLines.push(line.join(','));
    }

    const csvContent = csvLines.join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="cipms_projects_report.csv"');
    return res.send(csvContent);
  } catch (err) {
    next(err);
  }
}

// GET /api/analytics/export/tasks (CSV Download)
async function exportTasksCSV(req, res, next) {
  try {
    const [rows] = await db.query(
      `SELECT 
        t.id, t.title, p.title as project_title,
        t.priority, t.status, t.start_date, t.due_date, t.completed_at,
        u_assign.name as assignee_name, u_assign.email as assignee_email
       FROM tasks t
       JOIN projects p ON t.project_id = p.id
       LEFT JOIN users u_assign ON t.assigned_to = u_assign.id
       ORDER BY t.project_id ASC, t.due_date ASC`
    );

    const headers = [
      'Task ID', 'Title', 'Project Title', 'Priority', 'Status',
      'Start Date', 'Due Date', 'Completed At', 'Assignee Name', 'Assignee Email'
    ];

    const csvLines = [headers.join(',')];

    for (const r of rows) {
      const line = [
        r.id,
        `"${(r.title || '').replace(/"/g, '""')}"`,
        `"${(r.project_title || '').replace(/"/g, '""')}"`,
        r.priority,
        r.status,
        r.start_date || 'N/A',
        r.due_date,
        r.completed_at || 'Pending',
        `"${(r.assignee_name || 'Unassigned').replace(/"/g, '""')}"`,
        `"${(r.assignee_email || 'N/A').replace(/"/g, '""')}"`
      ];
      csvLines.push(line.join(','));
    }

    const csvContent = csvLines.join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="cipms_tasks_report.csv"');
    return res.send(csvContent);
  } catch (err) {
    next(err);
  }
}

// GET /api/analytics/projects
async function getProjectAnalytics(req, res, next) {
  try {
    const [counts] = await db.query(
      `SELECT 
        COUNT(*) as total_projects,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as active_projects,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_projects,
        SUM(CASE WHEN status = 'under_review' THEN 1 ELSE 0 END) as under_review_projects,
        ROUND(AVG(progress_percentage), 1) as average_progress
       FROM projects`
    );

    const [domainStats] = await db.query(
      `SELECT domain, COUNT(*) as count, ROUND(AVG(progress_percentage), 1) as avg_progress 
       FROM projects 
       GROUP BY domain 
       ORDER BY count DESC`
    );

    const [statusStats] = await db.query(
      `SELECT status, COUNT(*) as count FROM projects GROUP BY status`
    );

    const [visibilityStats] = await db.query(
      `SELECT visibility, COUNT(*) as count FROM projects GROUP BY visibility`
    );

    return res.json({
      success: true,
      summary: counts[0],
      domainDistribution: domainStats,
      statusDistribution: statusStats,
      visibilityDistribution: visibilityStats
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/analytics/tasks
async function getTaskAnalytics(req, res, next) {
  try {
    const [counts] = await db.query(
      `SELECT 
        COUNT(*) as total_tasks,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed_tasks,
        SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) as in_progress_tasks,
        SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending_tasks,
        SUM(CASE WHEN status != 'Completed' AND due_date < date('now') THEN 1 ELSE 0 END) as overdue_tasks
       FROM tasks`
    );

    const total = parseInt(counts[0].total_tasks || 0, 10);
    const completed = parseInt(counts[0].completed_tasks || 0, 10);
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    const [priorityStats] = await db.query(
      `SELECT priority, COUNT(*) as count FROM tasks GROUP BY priority`
    );

    const [statusStats] = await db.query(
      `SELECT status, COUNT(*) as count FROM tasks GROUP BY status`
    );

    return res.json({
      success: true,
      summary: {
        ...counts[0],
        completionRatePercentage: completionRate
      },
      priorityDistribution: priorityStats,
      statusDistribution: statusStats
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboardMetrics,
  getProjectAnalytics,
  getTaskAnalytics,
  exportProjectsCSV,
  exportTasksCSV
};
