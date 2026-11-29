import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../app';
import { initDatabase } from '../config/db';

let leaderToken = null;
let teamProjectId = null;

beforeAll(async () => {
  await initDatabase();

  const res = await request(app)
    .post('/api/auth/login')
    .send({
      email: 'aarav.sharma@cipms.edu',
      password: 'Password@123'
    });
  leaderToken = res.body.token;

  // Create project with max_team_size = 2 (Leader + 1 member)
  const projRes = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${leaderToken}`)
    .send({
      title: 'Team Limit Test Project',
      description: 'Testing team constraints.',
      problem_statement: 'Team management limits.',
      domain: 'Education Technology',
      objectives: 'Verify limits.',
      tech_stack: 'Node, React',
      start_date: '2026-09-01',
      end_date: '2026-12-31',
      max_team_size: 2
    });

  teamProjectId = projRes.body.projectId;
});

describe('Team Management & Constraint Tests', () => {
  it('should successfully add a valid member to the project', async () => {
    // Add Priya Verma (id=5)
    const res = await request(app)
      .post(`/api/teams/project/${teamProjectId}`)
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({
        user_id: 5,
        project_role: 'Lead Designer'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    const checkRes = await request(app)
      .get(`/api/teams/project/${teamProjectId}`)
      .set('Authorization', `Bearer ${leaderToken}`);

    expect(checkRes.body.members.length).toBe(2);
  });

  it('should prevent duplicate membership for the same user in a project', async () => {
    // Attempt adding Priya Verma (id=5) again
    const res = await request(app)
      .post(`/api/teams/project/${teamProjectId}`)
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({
        user_id: 5,
        project_role: 'Duplicate Member'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/already a member/i);
  });

  it('should enforce maximum team size capacity', async () => {
    // Team already has 2 members (Aarav and Priya). Max size is 2.
    // Attempt adding Rohit Kumar (id=6)
    const res = await request(app)
      .post(`/api/teams/project/${teamProjectId}`)
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({
        user_id: 6,
        project_role: 'Third Member Exceeding Limit'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/maximum configured limit/i);
  });

  it('should prevent removing the project leader from the team', async () => {
    // Leader is Aarav Sharma (id=4)
    const res = await request(app)
      .delete(`/api/teams/project/${teamProjectId}/4`)
      .set('Authorization', `Bearer ${leaderToken}`);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/cannot remove the project leader/i);
  });

  it('should successfully remove a regular team member', async () => {
    // Remove Priya Verma (id=5)
    const res = await request(app)
      .delete(`/api/teams/project/${teamProjectId}/5`)
      .set('Authorization', `Bearer ${leaderToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const checkRes = await request(app)
      .get(`/api/teams/project/${teamProjectId}`)
      .set('Authorization', `Bearer ${leaderToken}`);

    expect(checkRes.body.members.length).toBe(1);

    // Clean up test project
    await request(app)
      .delete(`/api/projects/${teamProjectId}`)
      .set('Authorization', `Bearer ${leaderToken}`);
  });
});
