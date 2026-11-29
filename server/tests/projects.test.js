import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../app';
import { initDatabase } from '../config/db';

let studentToken = null;
let createdProjectId = null;

beforeAll(async () => {
  await initDatabase();
  const res = await request(app)
    .post('/api/auth/login')
    .send({
      email: 'aarav.sharma@cipms.edu',
      password: 'Password@123'
    });
  studentToken = res.body.token;
});

describe('Project Management API Tests', () => {
  it('should list projects with domain and search filters', async () => {
    const res = await request(app)
      .get('/api/projects?domain=Healthcare Technology')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.projects)).toBe(true);
    expect(res.body.projects.length).toBeGreaterThan(0);
    expect(res.body.projects[0].domain).toBe('Healthcare Technology');
  });

  it('should get project details by id including members, tasks, and reviews', async () => {
    const res = await request(app)
      .get('/api/projects/1')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.project).toBeDefined();
    expect(res.body.project.title).toMatch(/Smart Healthcare/i);
    expect(Array.isArray(res.body.project.members)).toBe(true);
    expect(Array.isArray(res.body.project.tasks)).toBe(true);
    expect(Array.isArray(res.body.project.milestones)).toBe(true);
  });

  it('should reject project creation with missing required fields', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Incomplete Project'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should reject project creation when end_date is before start_date', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Invalid Date Project',
        description: 'Test description',
        problem_statement: 'Test problem',
        domain: 'Web Development',
        objectives: 'Test objectives',
        tech_stack: 'React, Node',
        start_date: '2026-12-01',
        end_date: '2026-11-01'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/completion date must be after/i);
  });

  it('should create a new project and automatically register leader as member', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Autonomous Drone Navigation System',
        description: 'Obstacle avoidance using computer vision and edge computing on low-power microcontrollers.',
        problem_statement: 'Autonomous indoor search and rescue drones crash due to LiDAR blind spots.',
        domain: 'Internet of Things',
        objectives: '1. Train stereo-depth CNN model.\n2. Deploy on ESP32-CAM module.',
        tech_stack: 'C++, OpenCV, Python, FreeRTOS',
        start_date: '2026-09-01',
        end_date: '2026-12-30',
        max_team_size: 4,
        visibility: 'public'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.projectId).toBeDefined();
    createdProjectId = res.body.projectId;

    // Verify leader is in project_members
    const checkRes = await request(app)
      .get(`/api/projects/${createdProjectId}`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(checkRes.body.project.members.length).toBe(1);
    expect(checkRes.body.project.members[0].project_role).toBe('Project Leader');
  });

  it('should update project metadata by the leader', async () => {
    const res = await request(app)
      .put(`/api/projects/${createdProjectId}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Autonomous Drone Navigation System (Updated)',
        status: 'in_progress'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('should delete project and its resources by the leader', async () => {
    const res = await request(app)
      .delete(`/api/projects/${createdProjectId}`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const getRes = await request(app)
      .get(`/api/projects/${createdProjectId}`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(getRes.status).toBe(404);
  });
});
