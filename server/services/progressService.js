const db = require('../config/db');

/**
 * Calculates and updates the project progress percentage based on completed tasks.
 * Formula: Progress (%) = (Completed Tasks / Total Tasks) * 100
 * Edge case: 0 tasks = 0%
 */
async function recalculateProjectProgress(projectId) {
  const [taskStats] = await db.query(
    `SELECT 
       COUNT(*) as total_tasks,
       SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed_tasks
     FROM tasks 
     WHERE project_id = ?`,
    [projectId]
  );

  const total = parseInt(taskStats[0].total_tasks || 0, 10);
  const completed = parseInt(taskStats[0].completed_tasks || 0, 10);

  const progressPercentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  // Update project progress
  await db.query(
    'UPDATE projects SET progress_percentage = ? WHERE id = ?',
    [progressPercentage, projectId]
  );

  return {
    projectId,
    totalTasks: total,
    completedTasks: completed,
    progressPercentage
  };
}

module.exports = {
  recalculateProjectProgress
};
