const db = require('../config/db');
const { logActivity } = require('../services/activityService');
const { notifyProjectTeam, createNotification } = require('../services/notificationService');

// GET /api/projects/:id/reviews
async function getProjectReviews(req, res, next) {
  try {
    const projectId = req.params.id;

    const [reviews] = await db.query(
      `SELECT fr.*, u.name AS faculty_name, u.email AS faculty_email, u.department AS faculty_dept
       FROM faculty_reviews fr
       JOIN users u ON fr.faculty_id = u.id
       WHERE fr.project_id = ?
       ORDER BY fr.review_date DESC, fr.created_at DESC`,
      [projectId]
    );

    return res.json({
      success: true,
      reviews
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/reviews - All reviews for faculty dashboard
async function getAllFacultyReviews(req, res, next) {
  try {
    const facultyId = req.user.role === 'faculty' ? req.user.id : null;

    let sql = `
      SELECT 
        fr.*,
        p.title AS project_title,
        p.domain AS project_domain,
        p.leader_id,
        u_lead.name AS leader_name,
        u_fac.name AS faculty_name
      FROM faculty_reviews fr
      JOIN projects p ON fr.project_id = p.id
      JOIN users u_lead ON p.leader_id = u_lead.id
      JOIN users u_fac ON fr.faculty_id = u_fac.id
    `;
    const params = [];

    if (facultyId) {
      sql += ` WHERE fr.faculty_id = ? OR p.faculty_id = ?`;
      params.push(facultyId, facultyId);
    }

    sql += ` ORDER BY fr.review_date DESC`;

    const [reviews] = await db.query(sql, params);

    return res.json({
      success: true,
      reviews
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/projects/:id/reviews
async function submitFacultyReview(req, res, next) {
  try {
    const projectId = req.params.id;
    const { status = 'Approved', comments, rating = 4 } = req.body;

    if (!comments || comments.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Feedback comments are required.'
      });
    }

    const parsedRating = parseInt(rating, 10);
    if (isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Evaluation rating must be an integer between 1 and 5 stars.'
      });
    }

    const validReviewStatuses = ['Approved', 'Revision Required', 'Under Review', 'Pending Review'];
    if (status && !validReviewStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Review status must be one of: ${validReviewStatuses.join(', ')}`
      });
    }

    // Normalize status to standard values ('Pending Review' -> 'Under Review')
    const normalizedStatus = (status === 'Pending Review') ? 'Under Review' : status;

    const [projects] = await db.query('SELECT id, title, leader_id, faculty_id FROM projects WHERE id = ?', [projectId]);
    if (projects.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    const project = projects[0];

    // Authorization: If project is already assigned to a specific faculty member, only that faculty or admin can review
    if (req.user.role === 'faculty' && project.faculty_id && project.faculty_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not assigned as the faculty mentor for this project.'
      });
    }

    const facultyId = req.user.id;
    const reviewDate = new Date().toISOString().split('T')[0];

    const [result] = await db.query(
      `INSERT INTO faculty_reviews (project_id, faculty_id, status, comments, rating, review_date) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [projectId, facultyId, normalizedStatus, comments.trim(), parsedRating, reviewDate]
    );

    // If project has no faculty assigned yet, assign reviewing faculty
    if (!project.faculty_id) {
      await db.query('UPDATE projects SET faculty_id = ? WHERE id = ?', [facultyId, projectId]);
    }

    // Update project status if approved, revision required, or under review
    let updatedProjectStatus = null;
    if (normalizedStatus === 'Approved') {
      updatedProjectStatus = 'in_progress';
    } else if (normalizedStatus === 'Revision Required') {
      updatedProjectStatus = 'revision_required';
    } else if (normalizedStatus === 'Under Review') {
      updatedProjectStatus = 'under_review';
    }

    if (updatedProjectStatus) {
      await db.query('UPDATE projects SET status = ? WHERE id = ?', [updatedProjectStatus, projectId]);
    }

    // Notify project team
    let notificationTitle = 'Faculty Review Submitted';
    if (normalizedStatus === 'Approved') {
      notificationTitle = 'Faculty Review Approved';
    } else if (normalizedStatus === 'Revision Required') {
      notificationTitle = 'Project Revision Requested';
    } else if (normalizedStatus === 'Under Review') {
      notificationTitle = 'Faculty Review: Under Review';
    }

    await notifyProjectTeam(
      projectId,
      notificationTitle,
      `${req.user.name} submitted a project review: "${normalizedStatus}". Rating: ${rating}/5.`,
      'review',
      `/projects/${projectId}`
    );

    await logActivity(
      projectId,
      facultyId,
      'FACULTY_REVIEW_SUBMITTED',
      `${req.user.name} submitted review with status "${status}" (${rating}/5)`
    );

    return res.status(201).json({
      success: true,
      message: 'Faculty review submitted successfully.',
      reviewId: result.insertId
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProjectReviews,
  getAllFacultyReviews,
  submitFacultyReview
};
