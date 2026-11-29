import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../app';
import { initDatabase } from '../config/db';

let studentToken = null;
let facultyToken = null;
let adminToken = null;

beforeAll(async () => {
  await initDatabase();

  // Student (Aarav Sharma)
  const studentRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'aarav.sharma@cipms.edu', password: 'Password@123' });
  studentToken = studentRes.body.token;

  // Faculty (Prof. Sunita Sharma)
  const facultyRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'faculty.sharma@cipms.edu', password: 'Password@123' });
  facultyToken = facultyRes.body.token;

  // Admin (System Administrator)
  const adminRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@cipms.edu', password: 'Password@123' });
  adminToken = adminRes.body.token;
});

describe('Role-Based Access Control (RBAC) & Security Tests', () => {
  it('Security: Student must be forbidden from accessing admin user creation', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        name: 'Malicious Faculty',
        email: 'malicious@cipms.edu',
        password: 'Password@123',
        role: 'faculty'
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('Security: Student must be forbidden from toggling user status', async () => {
    const res = await request(app)
      .patch('/api/users/6/status')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ status: 'inactive' });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('Security: Student must be forbidden from submitting faculty reviews', async () => {
    const res = await request(app)
      .post('/api/reviews/project/1')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        status: 'Approved',
        comments: 'Student forged approval',
        rating: 5
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('Faculty should be permitted to submit faculty reviews', async () => {
    const res = await request(app)
      .post('/api/reviews/project/1')
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        status: 'Approved',
        comments: 'Legitimate evaluation from authorized faculty coordinator.',
        rating: 5
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });

  it('Admin should be permitted to create new faculty accounts', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Prof. Ramesh Kulkarni',
        email: 'ramesh.kulkarni@cipms.edu',
        password: 'Password@123',
        role: 'faculty',
        department: 'Electrical Engineering'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });

  it('Security: An unauthorized student cannot update or delete someone else project', async () => {
    // Project 2 is led by Priya Verma (id=5). Aarav Sharma (id=4) is studentToken.
    const res = await request(app)
      .put('/api/projects/2')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Hacked Project Title'
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/only the project leader or administrator/i);
  });
});
