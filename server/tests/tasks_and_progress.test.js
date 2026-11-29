import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../app';
import { initDatabase, query } from '../config/db';

let leaderToken = null;
let testProjectId = null;

beforeAll(async () => {
  await initDatabase();

  // Login as Aarav Sharma (student/leader, id=4)
  const res = await request(app)
    .post('/api/auth/login')
    .send({
      email: 'aarav.sharma@cipms.edu',
      password: 'Password@123'
    });
  leaderToken = res.body.token;

  // Create isolated project for progress testing
  const projRes = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${leaderToken}`)
    .send({
      title: 'Progress Testing Sandbox Project',
      description: 'Used solely for automated testing of task progress formulas.',
      problem_statement: 'Accurate progress formula verification.',
      domain: 'Web Development',
      objectives: 'Verify 0%, 60%, 80%, and 100% thresholds.',
      tech_stack: 'JavaScript, MySQL',
      start_date: '2026-09-01',
      end_date: '2026-12-31',
      max_team_size: 5
    });

  testProjectId = projRes.body.projectId;

  // Add Priya Verma (id=5) as team member
  await request(app)
    .post(`/api/teams/project/${testProjectId}`)
    .set('Authorization', `Bearer ${leaderToken}`)
    .send({
      user_id: 5,
      project_role: 'Developer'
    });
});

describe('Task Management & Progress Calculation Tests', () => {
  it('Edge case: Project with 0 tasks must have exactly 0% progress', async () => {
    const res = await request(app)
      .get(`/api/projects/${testProjectId}`)
      .set('Authorization', `Bearer ${leaderToken}`);

    expect(res.status).toBe(200);
    expect(res.body.project.progress_percentage).toBe(0);
  });

  it('should reject task assignment to a user who is not a team member', async () => {
    // User id=7 is Ananya Sen, NOT in this project
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({
        project_id: testProjectId,
        title: 'Unauthorized Task Assignment',
        assigned_to: 7,
        due_date: '2026-11-30'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/must be an active member/i);
  });

  it('Formula verification: 1 completed task out of 1 total task = 100%', async () => {
    // Create 1 completed task
    const taskRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({
        project_id: testProjectId,
        title: 'Single Task For 100% Test',
        assigned_to: 4,
        status: 'Completed',
        due_date: '2026-11-25'
      });

    expect(taskRes.status).toBe(201);
    expect(taskRes.body.projectProgress).toBe(100);

    const projRes = await request(app)
      .get(`/api/projects/${testProjectId}`)
      .set('Authorization', `Bearer ${leaderToken}`);
    expect(projRes.body.project.progress_percentage).toBe(100);

    // Clean up task for next test
    await request(app)
      .delete(`/api/tasks/${taskRes.body.taskId}`)
      .set('Authorization', `Bearer ${leaderToken}`);
  });

  it('Formula verification: 6 completed tasks out of 10 total tasks = 60%', async () => {
    const createdTaskIds = [];

    // Create 6 Completed tasks
    for (let i = 1; i <= 6; i++) {
      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({
          project_id: testProjectId,
          title: `Completed Task #${i}`,
          assigned_to: 4,
          status: 'Completed',
          due_date: '2026-11-28'
        });
      createdTaskIds.push(res.body.taskId);
    }

    // Create 4 Pending tasks
    for (let i = 7; i <= 10; i++) {
      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({
          project_id: testProjectId,
          title: `Pending Task #${i}`,
          assigned_to: 5,
          status: 'Pending',
          due_date: '2026-11-30'
        });
      createdTaskIds.push(res.body.taskId);
    }

    const projRes = await request(app)
      .get(`/api/projects/${testProjectId}`)
      .set('Authorization', `Bearer ${leaderToken}`);

    // Total = 10, Completed = 6 => (6 / 10) * 100 = 60%
    expect(projRes.body.project.progress_percentage).toBe(60);

    // Formula verification: Complete 2 more tasks -> 8 out of 10 = 80%
    await request(app)
      .patch(`/api/tasks/${createdTaskIds[6]}/status`)
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ status: 'Completed' });

    await request(app)
      .patch(`/api/tasks/${createdTaskIds[7]}/status`)
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ status: 'Completed' });

    const updatedProjRes = await request(app)
      .get(`/api/projects/${testProjectId}`)
      .set('Authorization', `Bearer ${leaderToken}`);

    // Total = 10, Completed = 8 => (8 / 10) * 100 = 80%
    expect(updatedProjRes.body.project.progress_percentage).toBe(80);

    // Cleanup project
    await request(app)
      .delete(`/api/projects/${testProjectId}`)
      .set('Authorization', `Bearer ${leaderToken}`);
  });
});
