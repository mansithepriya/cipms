const db = require('../config/db');

async function logActivity(projectId, userId, action, details) {
  try {
    await db.query(
      `INSERT INTO activity_logs (project_id, user_id, action, details) 
       VALUES (?, ?, ?, ?)`,
      [projectId || null, userId, action, details]
    );
  } catch (err) {
    console.error('Failed to log activity:', err.message);
  }
}

module.exports = {
  logActivity
};
