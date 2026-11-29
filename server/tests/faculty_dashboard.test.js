import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../app';
import { initDatabase } from '../config/db';

let facultyToken = null;
let assignedProjectId = null;

beforeAll(async () => {
  await initDatabase();

  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({
      email: 'faculty.sharma@cipms.edu',
      password: 'Password@123'
    });
  facultyToken = loginRes.body.token;
});

describe('Faculty Coordinator Dashboard & Review API Tests', () => {
  it('GET /api/analytics/dashboard should return complete faculty metrics', async () => {
    const res = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${facultyToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.roleSpecific).toBeDefined();

    const rs = res.body.roleSpecific;
    expect(rs.assignedProjects).toBeDefined();
    expect(Array.isArray(rs.assignedProjects)).toBe(true);
    expect(rs.assignedProjects.length).toBeGreaterThan(0);

    const firstProject = rs.assignedProjects[0];
    assignedProjectId = firstProject.id;
    expect(firstProject.members).toBeDefined();
    expect(Array.isArray(firstProject.members)).toBe(true);
    expect(firstProject.milestones).toBeDefined();
    expect(Array.isArray(firstProject.milestones)).toBe(true);

    expect(typeof rs.awaitingReviewCount).toBe('number');
    expect(typeof rs.activeCount).toBe('number');
    expect(typeof rs.completedCount).toBe('number');
    expect(typeof rs.revisionRequiredCount).toBe('number');
    expect(typeof rs.requiringAttentionCount).toBe('number');

    expect(Array.isArray(rs.upcomingDeadlines)).toBe(true);
    expect(Array.isArray(rs.upcomingMilestones)).toBe(true);
    expect(Array.isArray(rs.recentReviews)).toBe(true);
  });

  it('POST /api/reviews/project/:id accepts "Pending Review" and normalizes to "Under Review"', async () => {
    const res = await request(app)
      .post(`/api/reviews/project/${assignedProjectId}`)
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        status: 'Pending Review',
        rating: 4,
        comments: 'Faculty initial review pending further inspection.'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    // Verify project status changed to under_review
    const projRes = await request(app)
      .get(`/api/projects/${assignedProjectId}`)
      .set('Authorization', `Bearer ${facultyToken}`);
    expect(projRes.body.project.status).toBe('under_review');
  });

  it('POST /api/reviews/project/:id accepts "Revision Required" and sets status to revision_required', async () => {
    const res = await request(app)
      .post(`/api/reviews/project/${assignedProjectId}`)
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        status: 'Revision Required',
        rating: 3,
        comments: 'Please update system architecture diagram and add validation test suite.'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    const projRes = await request(app)
      .get(`/api/projects/${assignedProjectId}`)
      .set('Authorization', `Bearer ${facultyToken}`);
    expect(projRes.body.project.status).toBe('revision_required');
  });

  it('POST /api/reviews/project/:id accepts "Approved" and sets status to in_progress', async () => {
    const res = await request(app)
      .post(`/api/reviews/project/${assignedProjectId}`)
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        status: 'Approved',
        rating: 5,
        comments: 'Milestones met with excellent code quality. Approved for next phase.'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    const projRes = await request(app)
      .get(`/api/projects/${assignedProjectId}`)
      .set('Authorization', `Bearer ${facultyToken}`);
    expect(projRes.body.project.status).toBe('in_progress');
  });

  it('POST /api/reviews/project/:id rejects invalid status with 400', async () => {
    const res = await request(app)
      .post(`/api/reviews/project/${assignedProjectId}`)
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        status: 'InvalidStatusXYZ',
        rating: 4,
        comments: 'Testing invalid status.'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
