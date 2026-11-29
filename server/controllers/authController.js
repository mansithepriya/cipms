const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { JWT_SECRET } = require('../middleware/auth');
const { logActivity } = require('../services/activityService');

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
};

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// POST /api/auth/register
async function register(req, res, next) {
  try {
    const { name, email, password, confirmPassword, department, academic_year, role } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required fields.'
      });
    }

    if (confirmPassword && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters in length.'
      });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    // Role restrictions: Public registration only allowed for 'student'
    const assignedRole = role || 'student';
    if (assignedRole !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Public registration is permitted for student accounts only. Faculty and admin accounts must be created by administrators.'
      });
    }

    // Duplicate check
    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists.'
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userDept = department || 'Computer Science & Engineering';
    const userYear = academic_year || '3rd Year (B.Tech)';

    const [result] = await db.query(
      `INSERT INTO users (name, email, password_hash, role, department, academic_year, status) 
       VALUES (?, ?, ?, ?, ?, ?, 'active')`,
      [name.trim(), email.toLowerCase().trim(), passwordHash, assignedRole, userDept, userYear]
    );

    const userId = result.insertId;
    const user = {
      id: userId,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      role: assignedRole,
      department: userDept,
      academic_year: userYear,
      status: 'active'
    };

    const token = generateToken(user);
    res.cookie('token', token, COOKIE_OPTIONS);

    await logActivity(null, userId, 'USER_REGISTERED', `Student account registered: ${user.name} (${user.email})`);

    return res.status(201).json({
      success: true,
      message: 'Registration successful! Welcome to CIPMS.',
      token,
      user
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/login
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.'
      });
    }

    const [rows] = await db.query(
      'SELECT id, name, email, password_hash, role, department, academic_year, status FROM users WHERE email = ?',
      [email.toLowerCase().trim()]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const user = rows[0];

    if (user.status === 'inactive') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact the administrator.'
      });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      academic_year: user.academic_year,
      status: user.status
    };

    const token = generateToken(safeUser);
    res.cookie('token', token, COOKIE_OPTIONS);

    await logActivity(null, user.id, 'USER_LOGIN', `User logged in: ${user.name}`);

    return res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: safeUser
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/logout
function logout(req, res) {
  res.clearCookie('token', COOKIE_OPTIONS);
  return res.json({
    success: true,
    message: 'Logged out successfully.'
  });
}

// GET /api/auth/me
async function getMe(req, res) {
  return res.json({
    success: true,
    user: req.user
  });
}

// POST /api/auth/demo-login
async function demoLogin(req, res, next) {
  try {
    const { role = 'student', email } = req.body;

    let targetEmail = email;
    if (!targetEmail) {
      if (role === 'admin') targetEmail = 'admin@cipms.edu';
      else if (role === 'faculty') targetEmail = 'faculty.sharma@cipms.edu';
      else if (role === 'leader') targetEmail = 'aarav.sharma@cipms.edu';
      else targetEmail = 'priya.verma@cipms.edu';
    }

    const [rows] = await db.query(
      'SELECT id, name, email, role, department, academic_year, status FROM users WHERE email = ?',
      [targetEmail]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Demo user for role ${role} not found.`
      });
    }

    const user = rows[0];
    const token = generateToken(user);
    res.cookie('token', token, COOKIE_OPTIONS);

    await logActivity(null, user.id, 'DEMO_LOGIN', `Demo session started for role: ${user.role} (${user.email})`);

    return res.json({
      success: true,
      message: `Demo login successful as ${user.name} (${user.role.toUpperCase()})`,
      token,
      user
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  logout,
  getMe,
  demoLogin
};
