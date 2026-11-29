const db = require('../config/db');

async function createNotification(userId, title, message, type = 'system', link = null) {
  try {
    const [result] = await db.query(
      `INSERT INTO notifications (user_id, title, message, type, link, is_read) 
       VALUES (?, ?, ?, ?, ?, 0)`,
      [userId, title, message, type, link]
    );
    return result.insertId;
  } catch (err) {
    console.error('Failed to create notification:', err.message);
    return null;
  }
}

async function notifyProjectTeam(projectId, title, message, type = 'system', link = null, excludeUserId = null) {
  try {
    const [members] = await db.query(
      'SELECT user_id FROM project_members WHERE project_id = ?',
      [projectId]
    );

    for (const member of members) {
      if (excludeUserId && member.user_id === excludeUserId) continue;
      await createNotification(member.user_id, title, message, type, link);
    }
  } catch (err) {
    console.error('Failed to notify project team:', err.message);
  }
}

async function checkAndDispatchDeadlineNotifications(userId = null) {
  try {
    let sql = `
      SELECT t.id, t.title, t.due_date, t.assigned_to, p.title as project_title,
             CASE 
               WHEN t.due_date < date('now') THEN 'overdue'
               WHEN t.due_date <= date('now', '+2 days') THEN 'approaching'
               ELSE 'on_track'
             END as deadline_status
      FROM tasks t
      JOIN projects p ON t.project_id = p.id
      WHERE t.status != 'Completed'
    `;
    const params = [];

    if (userId) {
      sql += ' AND t.assigned_to = ?';
      params.push(userId);
    }

    const [tasks] = await db.query(sql, params);

    for (const t of tasks) {
      const taskLink = `/tasks/${t.id}`;
      if (t.deadline_status === 'overdue') {
        const [existing] = await db.query(
          "SELECT id FROM notifications WHERE user_id = ? AND link = ? AND title LIKE '%Overdue%'",
          [t.assigned_to, taskLink]
        );
        if (existing.length === 0) {
          await createNotification(
            t.assigned_to,
            `Overdue Task: "${t.title}"`,
            `Deliverable "${t.title}" for project "${t.project_title}" was due on ${t.due_date} and is overdue.`,
            'deadline',
            taskLink
          );
        }
      } else if (t.deadline_status === 'approaching') {
        const [existing] = await db.query(
          "SELECT id FROM notifications WHERE user_id = ? AND link = ? AND title LIKE '%Approaching%'",
          [t.assigned_to, taskLink]
        );
        if (existing.length === 0) {
          await createNotification(
            t.assigned_to,
            `Deadline Approaching: "${t.title}"`,
            `Deliverable "${t.title}" for project "${t.project_title}" is due soon (${t.due_date}).`,
            'deadline',
            taskLink
          );
        }
      }
    }
  } catch (err) {
    console.error('Failed to dispatch deadline notifications:', err.message);
  }
}

module.exports = {
  createNotification,
  notifyProjectTeam,
  checkAndDispatchDeadlineNotifications
};
