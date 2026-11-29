const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { logActivity } = require('../services/activityService');

// GET /api/users - List users with filtering
async function getUsers(req, res, next) {
  try {
    const { role, department, status, search } = req.query;

    let sql = 'SELECT id, name, email, role, department, academic_year, status, created_at FROM users WHERE 1=1';
    const params = [];

    if (role) {
      if (role === 'student_and_leader') {
        sql += ' AND (role = ? OR role = ?)';
        params.push('student', 'leader');
      } else {
        sql += ' AND role = ?';
        params.push(role);
      }
    }

    if (department) {
      sql += ' AND department = ?';
      params.push(department);
    }

    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }

    if (search) {
      sql += ' AND (name LIKE ? OR email LIKE ?)';
      const term = `%${search}%`;
      params.push(term, term);
    }

    sql += ' ORDER BY name ASC';

    const [users] = await db.query(sql, params);

    return res.json({
      success: true,
      count: users.length,
      users
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/users/:id
async function getUserById(req, res, next) {
  try {
    const userId = req.params.id;

    const [rows] = await db.query(
      'SELECT id, name, email, role, department, academic_year, status, created_at FROM users WHERE id = ?',
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    return res.json({
      success: true,
      user: rows[0]
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/users - Admin-only user creation (Faculty / Staff)
async function createUser(req, res, next) {
  try {
    const { name, email, password, role = 'faculty', department, academic_year } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.'
      });
    }

    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists.'
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const dept = department || 'Computer Science & Engineering';
    const year = academic_year || (role === 'student' ? '3rd Year (B.Tech)' : 'Faculty / Staff');

    const [result] = await db.query(
      `INSERT INTO users (name, email, password_hash, role, department, academic_year, status) 
       VALUES (?, ?, ?, ?, ?, ?, 'active')`,
      [name.trim(), email.toLowerCase().trim(), passwordHash, role, dept, year]
    );

    await logActivity(null, req.user.id, 'USER_CREATED_BY_ADMIN', `Admin created ${role} account for ${name} (${email})`);

    const createdUser = {
      id: result.insertId,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      role,
      department: dept,
      academic_year: year,
      status: 'active'
    };

    return res.status(201).json({
      success: true,
      message: `${role.toUpperCase()} account created successfully.`,
      userId: result.insertId,
      user: createdUser
    });
  } catch (err) {
    next(err);
  }
}

// PUT /api/users/:id - Update profile
async function updateUser(req, res, next) {
  try {
    const targetUserId = parseInt(req.params.id, 10);
    const { name, department, academic_year, password } = req.body;

    // Authorization: self or admin
    if (req.user.role !== 'admin' && req.user.id !== targetUserId) {
      return res.status(403).json({
        success: false,
        message: 'You can only update your own profile.'
      });
    }

    let passwordHash = null;
    if (password && password.trim().length >= 6) {
      passwordHash = await bcrypt.hash(password, 10);
    }

    if (passwordHash) {
      await db.query(
        `UPDATE users SET
          name = COALESCE(?, name),
          department = COALESCE(?, department),
          academic_year = COALESCE(?, academic_year),
          password_hash = ?
         WHERE id = ?`,
        [name ? name.trim() : null, department ? department.trim() : null, academic_year ? academic_year.trim() : null, passwordHash, targetUserId]
      );
    } else {
      await db.query(
        `UPDATE users SET
          name = COALESCE(?, name),
          department = COALESCE(?, department),
          academic_year = COALESCE(?, academic_year)
         WHERE id = ?`,
        [name ? name.trim() : null, department ? department.trim() : null, academic_year ? academic_year.trim() : null, targetUserId]
      );
    }

    const [updatedRows] = await db.query(
      'SELECT id, name, email, role, department, academic_year, status FROM users WHERE id = ?',
      [targetUserId]
    );

    return res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: updatedRows[0]
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/users/:id/status - Admin only: toggle active/inactive
async function toggleUserStatus(req, res, next) {
  try {
    const targetUserId = parseInt(req.params.id, 10);
    const { status } = req.body;

    if (!['active', 'inactive'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be "active" or "inactive".'
      });
    }

    // Prevent deactivating own account
    if (req.user.id === targetUserId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own account.'
      });
    }

    await db.query('UPDATE users SET status = ? WHERE id = ?', [status, targetUserId]);

    await logActivity(
      null,
      req.user.id,
      'USER_STATUS_TOGGLED',
      `User #${targetUserId} status changed to "${status}" by admin ${req.user.name}`
    );

    return res.json({
      success: true,
      message: `User status changed to ${status}.`
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  toggleUserStatus
};
