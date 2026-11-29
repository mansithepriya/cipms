import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../app';
import { initDatabase } from '../config/db';

beforeAll(async () => {
  await initDatabase();
});

describe('Authentication & Authorization Tests', () => {
  const testStudent = {
    name: 'New Student Test',
    email: 'new.student@cipms.edu',
    password: 'Password@123',
    confirmPassword: 'Password@123',
    department: 'Computer Science & Engineering',
    academic_year: '3rd Year (B.Tech)',
    role: 'student'
  };

  it('should successfully register a new student account', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(testStudent);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe(testStudent.email);
    expect(res.body.user.role).toBe('student');
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('should reject duplicate email registration', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(testStudent);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/already exists/i);
  });

  it('should reject registration if password confirmation does not match', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        ...testStudent,
        email: 'mismatch@cipms.edu',
        confirmPassword: 'DifferentPassword'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/passwords do not match/i);
  });

  it('should prevent public registration with faculty or admin roles', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        ...testStudent,
        email: 'fake.admin@cipms.edu',
        role: 'admin'
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('should successfully login with valid credentials and return JWT cookie', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: testStudent.email,
        password: testStudent.password
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(testStudent.email);
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('should reject login with incorrect password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: testStudent.email,
        password: 'WrongPassword'
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should reject login for non-existent user', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'ghost.user@cipms.edu',
        password: 'Password@123'
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should successfully return profile via /api/auth/me when authenticated', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'aarav.sharma@cipms.edu',
        password: 'Password@123'
      });

    const token = loginRes.body.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.success).toBe(true);
    expect(meRes.body.user.email).toBe('aarav.sharma@cipms.edu');
    expect(meRes.body.user.role).toBe('leader');
  });

  it('Aarav Sharma demo-login for leader should return team leader role', async () => {
    const res = await request(app)
      .post('/api/auth/demo-login')
      .send({ role: 'leader' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe('aarav.sharma@cipms.edu');
    expect(res.body.user.role).toBe('leader');
  });

  it('should reject /api/auth/me without authentication token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
