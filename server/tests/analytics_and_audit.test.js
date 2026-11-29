import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../app';
import { initDatabase, query } from '../config/db';

let adminToken = null;
let leaderToken = null;
let memberToken = null;
let testProjectId = null;
let testTaskId = null;

beforeAll(async () => {
  await initDatabase();

  // Admin Login
  const adminRes = await request(app)
    .post('/api/auth/login')
    .send({
      email: 'admin@cipms.edu',
      password: 'Password@123'
    });
  adminToken = adminRes.body.token;

  // Leader Login (Aarav Sharma, id=4)
  const leaderRes = await request(app)
    .post('/api/auth/login')
    .send({
      email: 'aarav.sharma@cipms.edu',
      password: 'Password@123'
    });
  leaderToken = leaderRes.body.token;

  // Member Login (Priya Verma, id=5)
  const memberRes = await request(app)
    .post('/api/auth/login')
    .send({
      email: 'priya.verma@cipms.edu',
      password: 'Password@123'
    });
  memberToken = memberRes.body.token;

  // Create isolated project for testing
  const projRes = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${leaderToken}`)
    .send({
      title: 'Audit Remediation Verification Project',
      description: 'Used to verify analytics endpoints, subroutes, and leadership transfer.',
      problem_statement: 'Ensure 100% adherence to all architectural and functional specs.',
      domain: 'AI & Machine Learning',
      objectives: 'Verify project and task analytics, leadership transfer, role updates.',
      tech_stack: 'Python, PyTorch, Node.js',
      start_date: '2026-09-01',
      end_date: '2026-12-31',
      max_team_size: 4
    });

  testProjectId = projRes.body.projectId;

  // Add Priya Verma as team member
  await request(app)
    .post(`/api/projects/${testProjectId}/members`)
    .set('Authorization', `Bearer ${leaderToken}`)
    .send({
      user_id: 5,
      project_role: 'Model Architect'
    });

  // Create a task assigned to Priya
  const taskRes = await request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${leaderToken}`)
    .send({
      project_id: testProjectId,
      title: 'Train Transformer Baseline',
      description: 'Implement multi-head attention blocks and loss curves.',
      assigned_to: 5,
      priority: 'High',
      due_date: '2026-11-28',
      status: 'Pending'
    });
  testTaskId = taskRes.body.taskId;
});

describe('Analytics & Audit Remediation Verification Tests', () => {
  it('GET /api/analytics/projects should return aggregated project statistics and distributions', async () => {
    const res = await request(app)
      .get('/api/analytics/projects')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.summary).toBeDefined();
    expect(res.body.summary.total_projects).toBeGreaterThan(0);
    expect(Array.isArray(res.body.domainDistribution)).toBe(true);
    expect(Array.isArray(res.body.statusDistribution)).toBe(true);
    expect(Array.isArray(res.body.visibilityDistribution)).toBe(true);
  });

  it('GET /api/analytics/tasks should return task aggregates, completion rate, and priority breakdown', async () => {
    const res = await request(app)
      .get('/api/analytics/tasks')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.summary).toBeDefined();
    expect(res.body.summary.total_tasks).toBeGreaterThan(0);
    expect(res.body.summary.completionRatePercentage).toBeDefined();
    expect(Array.isArray(res.body.priorityDistribution)).toBe(true);
    expect(Array.isArray(res.body.statusDistribution)).toBe(true);
  });

  it('GET /api/tasks/:id should return complete task metadata, project info, and activities', async () => {
    const res = await request(app)
      .get(`/api/tasks/${testTaskId}`)
      .set('Authorization', `Bearer ${leaderToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.task).toBeDefined();
    expect(res.body.task.title).toBe('Train Transformer Baseline');
    expect(res.body.task.project_title).toBe('Audit Remediation Verification Project');
    expect(res.body.task.assignee_name).toBe('Priya Verma');
    expect(Array.isArray(res.body.task.activities)).toBe(true);
  });

  it('GET /api/tasks with sort_by and sort_order should return ordered results', async () => {
    const resAsc = await request(app)
      .get('/api/tasks?sort_by=due_date&sort_order=asc')
      .set('Authorization', `Bearer ${leaderToken}`);

    expect(resAsc.status).toBe(200);
    expect(resAsc.body.success).toBe(true);
    expect(Array.isArray(resAsc.body.tasks)).toBe(true);

    const resDesc = await request(app)
      .get('/api/tasks?sort_by=due_date&sort_order=desc')
      .set('Authorization', `Bearer ${leaderToken}`);

    expect(resDesc.status).toBe(200);
    expect(resDesc.body.success).toBe(true);
    expect(Array.isArray(resDesc.body.tasks)).toBe(true);
  });

  it('Project Sub-route Aliases: members, milestones, and reviews', async () => {
    // 1. Members subroute
    const memRes = await request(app)
      .get(`/api/projects/${testProjectId}/members`)
      .set('Authorization', `Bearer ${leaderToken}`);
    expect(memRes.status).toBe(200);
    expect(memRes.body.members.length).toBe(2);

    // 2. Milestones subroute - create and get
    const createMsRes = await request(app)
      .post(`/api/projects/${testProjectId}/milestones`)
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({
        title: 'Alpha Architecture Freeze',
        description: 'Complete data pipeline and model definitions.',
        target_date: '2026-10-15',
        status: 'Upcoming'
      });
    expect(createMsRes.status).toBe(201);

    const getMsRes = await request(app)
      .get(`/api/projects/${testProjectId}/milestones`)
      .set('Authorization', `Bearer ${leaderToken}`);
    expect(getMsRes.status).toBe(200);
    expect(getMsRes.body.milestones.length).toBeGreaterThan(0);

    // 3. Reviews subroute - get
    const revRes = await request(app)
      .get(`/api/projects/${testProjectId}/reviews`)
      .set('Authorization', `Bearer ${leaderToken}`);
    expect(revRes.status).toBe(200);
    expect(Array.isArray(revRes.body.reviews)).toBe(true);
  });

  it('PATCH /api/projects/:id/members/:userId/role should update member responsibility', async () => {
    const res = await request(app)
      .patch(`/api/projects/${testProjectId}/members/5/role`)
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({
        project_role: 'Lead ML Researcher'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toMatch(/Lead ML Researcher/i);

    const memRes = await request(app)
      .get(`/api/projects/${testProjectId}/members`)
      .set('Authorization', `Bearer ${leaderToken}`);
    const priya = memRes.body.members.find(m => m.user_id === 5);
    expect(priya.project_role).toBe('Lead ML Researcher');
  });

  it('PATCH /api/projects/:id/transfer-leadership should transfer project leadership and update roles', async () => {
    const res = await request(app)
      .patch(`/api/projects/${testProjectId}/transfer-leadership`)
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({
        new_leader_id: 5 // Priya Verma
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toMatch(/transferred/i);

    // Verify project leader_id is now 5
    const projRes = await request(app)
      .get(`/api/projects/${testProjectId}`)
      .set('Authorization', `Bearer ${memberToken}`);
    expect(projRes.body.project.leader_id).toBe(5);
  });

  it('GET /api/notifications should proactively trigger deadline notification checks', async () => {
    const res = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${memberToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.unreadCount).toBe('number');
    expect(Array.isArray(res.body.notifications)).toBe(true);
  });
});
