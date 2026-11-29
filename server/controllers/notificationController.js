const db = require('../config/db');
const { checkAndDispatchDeadlineNotifications } = require('../services/notificationService');

// GET /api/notifications
async function getNotifications(req, res, next) {
  try {
    const userId = req.user.id;

    // Proactively check and dispatch approaching deadline or overdue notifications
    await checkAndDispatchDeadlineNotifications(userId);

    const [notifications] = await db.query(
      `SELECT * FROM notifications 
       WHERE user_id = ? 
       ORDER BY created_at DESC 
       LIMIT 50`,
      [userId]
    );

    const [unreadRows] = await db.query(
      `SELECT COUNT(*) as unread_count 
       FROM notifications 
       WHERE user_id = ? AND is_read = 0`,
      [userId]
    );

    const unreadCount = parseInt(unreadRows[0].unread_count || 0, 10);

    return res.json({
      success: true,
      unreadCount,
      notifications
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/notifications/:id/read
async function markNotificationAsRead(req, res, next) {
  try {
    const notificationId = req.params.id;
    const userId = req.user.id;

    await db.query(
      'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
      [notificationId, userId]
    );

    return res.json({
      success: true,
      message: 'Notification marked as read.'
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/notifications/read-all
async function markAllNotificationsAsRead(req, res, next) {
  try {
    const userId = req.user.id;

    await db.query(
      'UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0',
      [userId]
    );

    return res.json({
      success: true,
      message: 'All notifications marked as read.'
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead
};
