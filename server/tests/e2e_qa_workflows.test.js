import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../app';
import { initDatabase, query } from '../config/db';

describe('End-to-End QA Workflow Test Suite (All 4 User Roles & Edge Cases)', () => {
  let adminToken;
  let facultyToken;
  let leaderToken;
  let memberToken;
  let newStudentToken;

  let newStudentId;
  let qaProjectId;
  let qaTaskId;
  let qaMilestoneId;
  let qaNotificationId;

  beforeAll(async () => {
    await initDatabase();

    // 1. Authenticate Admin
    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@cipms.edu', password: 'Password@123' });
    adminToken = adminRes.body.token;

    // 2. Authenticate Faculty Mentor (Prof. Sunita Sharma)
    const facultyRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'faculty.sharma@cipms.edu', password: 'Password@123' });
    facultyToken = facultyRes.body.token;

    // 3. Authenticate Team Leader Student (Aarav Sharma)
    const leaderRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'aarav.sharma@cipms.edu', password: 'Password@123' });
    leaderToken = leaderRes.body.token;

    // 4. Authenticate Team Member Student (Priya Verma)
    const memberRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'priya.verma@cipms.edu', password: 'Password@123' });
    memberToken = memberRes.body.token;
  });

  // ==========================================
  // ROLE 1: STUDENT REGISTRATION, AUTH & PROFILE
  // ==========================================
  describe('Role 1: Student Workflows & Input Validation', () => {
    it('QA-REG-01: Reject registration with missing required fields', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'qa.test@cipms.edu' }); // missing name and password

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/required/i);
    });

    it('QA-REG-02: Reject registration with invalid email format', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Invalid Email Tester',
          email: 'invalid-email-address',
          password: 'Password@123',
          confirmPassword: 'Password@123'
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/valid email/i);
    });

    it('QA-REG-03: Reject registration with password confirmation mismatch', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Mismatch Password Tester',
          email: 'mismatch@cipms.edu',
          password: 'Password@123',
          confirmPassword: 'Password@456'
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/passwords do not match/i);
    });

    it('QA-REG-04: Reject registration attempting privilege escalation (role: admin)', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Hacker Wannabe',
          email: 'hacker@cipms.edu',
          password: 'Password@123',
          confirmPassword: 'Password@123',
          role: 'admin'
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/public registration is permitted for student accounts only/i);
    });

    it('QA-REG-05: Successfully register a new student account', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Rohan Deshmukh',
          email: 'rohan.deshmukh@cipms.edu',
          password: 'Password@123',
          confirmPassword: 'Password@123',
          department: 'Computer Science & Engineering',
          academic_year: '3rd Year (B.Tech)'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.token).toBeDefined();
      expect(res.body.user).toBeDefined();
      expect(res.body.user.role).toBe('student');

      newStudentId = res.body.user.id;
      newStudentToken = res.body.token;
    });

    it('QA-REG-06: Reject duplicate registration with existing email', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Rohan Deshmukh Duplicate',
          email: 'rohan.deshmukh@cipms.edu',
          password: 'Password@123'
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/already exists/i);
    });

    it('QA-AUTH-01: Reject login with incorrect password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'rohan.deshmukh@cipms.edu',
          password: 'WrongPassword@999'
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/invalid email or password/i);
    });

    it('QA-AUTH-02: Verify session me check GET /api/auth/me returns safe profile without password hash', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${newStudentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.user.email).toBe('rohan.deshmukh@cipms.edu');
      expect(res.body.user.password_hash).toBeUndefined();
    });

    it('QA-SEC-01: Prevent horizontal privilege escalation (student modifying another user profile)', async () => {
      // Rohan (new student) attempts to modify Aarav's profile (id=4)
      const res = await request(app)
        .put('/api/users/4')
        .set('Authorization', `Bearer ${newStudentToken}`)
        .send({
          name: 'Malicious Name Hijack'
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });
  });

  // ==========================================
  // ROLE 2: TEAM LEADER WORKFLOWS & PROGRESS
  // ==========================================
  describe('Role 2: Team Leader Project Lifecycle, Team & Task Management', () => {
    it('QA-PROJ-01: Reject project creation with end_date before start_date', async () => {
      const res = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${newStudentToken}`)
        .send({
          title: 'Invalid Date Range Project',
          description: 'Testing date range validator',
          problem_statement: 'End date is earlier than start date',
          domain: 'Cybersecurity & Blockchain',
          objectives: 'Catch negative durations',
          tech_stack: 'Rust, Solidity',
          start_date: '2026-10-01',
          end_date: '2026-08-01' // Invalid: earlier than start date
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/completion date must be after/i);
    });

    it('QA-PROJ-02: Successfully create project and verify creator becomes Project Leader', async () => {
      const res = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${newStudentToken}`)
        .send({
          title: 'Autonomous Drone Swarm Navigation',
          description: 'Distributed path planning and collision avoidance using edge computing.',
          problem_statement: 'GPS-denied indoor coordination for multi-rotor swarms.',
          domain: 'IoT & Embedded Systems',
          objectives: 'Simulate 12 drones and maintain real-time mesh telemetry.',
          tech_stack: 'ROS2, C++, Python, PX4',
          start_date: '2026-09-01',
          end_date: '2026-12-15',
          max_team_size: 3,
          visibility: 'public'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.projectId).toBeDefined();

      qaProjectId = res.body.projectId;

      // Verify creator is automatically registered in project_members as Project Leader
      const membersRes = await request(app)
        .get(`/api/projects/${qaProjectId}/members`)
        .set('Authorization', `Bearer ${newStudentToken}`);

      expect(membersRes.status).toBe(200);
      expect(membersRes.body.members.length).toBe(1);
      expect(membersRes.body.members[0].user_id).toBe(newStudentId);
      expect(membersRes.body.members[0].project_role).toBe('Project Leader');
    });

    it('QA-PROJ-03: Zero-task project must have strictly 0% progress', async () => {
      const res = await request(app)
        .get(`/api/projects/${qaProjectId}`)
        .set('Authorization', `Bearer ${newStudentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.project.progress_percentage).toBe(0);
    });

    it('QA-TEAM-01: Leader adds team member successfully', async () => {
      // Add Priya Verma (id=5) as Hardware Telemetry Engineer
      const res = await request(app)
        .post(`/api/projects/${qaProjectId}/members`)
        .set('Authorization', `Bearer ${newStudentToken}`)
        .send({
          user_id: 5,
          project_role: 'Hardware Telemetry Engineer'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toMatch(/added to the team/i);
    });

    it('QA-TEAM-02: Prevent adding duplicate team member', async () => {
      const res = await request(app)
        .post(`/api/projects/${qaProjectId}/members`)
        .set('Authorization', `Bearer ${newStudentToken}`)
        .send({
          user_id: 5,
          project_role: 'Duplicate Member'
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/already a member/i);
    });

    it('QA-TEAM-03: Enforce max_team_size limit', async () => {
      // Current members: 2 (Rohan, Priya). max_team_size is 3.
      // Add 3rd member: Aarav Sharma (id=4)
      const res3 = await request(app)
        .post(`/api/projects/${qaProjectId}/members`)
        .set('Authorization', `Bearer ${newStudentToken}`)
        .send({ user_id: 4, project_role: 'Drone Control Algorithms' });
      expect(res3.status).toBe(201);

      // Attempt to add 4th member: Rohit Kumar (id=6) -> Should be rejected
      const res4 = await request(app)
        .post(`/api/projects/${qaProjectId}/members`)
        .set('Authorization', `Bearer ${newStudentToken}`)
        .send({ user_id: 6, project_role: 'Extra Member' });

      expect(res4.status).toBe(400);
      expect(res4.body.success).toBe(false);
      expect(res4.body.message).toMatch(/maximum configured limit of 3/i);
    });

    it('QA-TEAM-04: Non-leader member cannot add new team members', async () => {
      const res = await request(app)
        .post(`/api/projects/${qaProjectId}/members`)
        .set('Authorization', `Bearer ${memberToken}`) // Priya is regular member
        .send({ user_id: 7, project_role: 'Hacked Addition' });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/only the project leader or administrator/i);
    });

    it('QA-TASK-01: Reject task assignment to user who is not a team member', async () => {
      // User id=8 (Vikram Singh) is not in this project team
      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${newStudentToken}`)
        .send({
          project_id: qaProjectId,
          title: 'Implement Kalman Filter',
          assigned_to: 8,
          priority: 'High',
          due_date: '2026-11-30'
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/must be an active member/i);
    });

    it('QA-TASK-02: Leader assigns valid task to team member', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${newStudentToken}`)
        .send({
          project_id: qaProjectId,
          title: 'Implement Extended Kalman Filter',
          description: 'State estimation for IMU and optical flow sensors.',
          assigned_to: 5, // Priya Verma
          priority: 'High',
          due_date: '2026-11-29',
          status: 'Pending'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.taskId).toBeDefined();

      qaTaskId = res.body.taskId;
    });

    it('QA-TASK-03: Member updates assigned task status and verifies progress recalculation', async () => {
      // 1 task total, currently Pending -> Progress should be 0%
      let projRes = await request(app)
        .get(`/api/projects/${qaProjectId}`)
        .set('Authorization', `Bearer ${newStudentToken}`);
      expect(projRes.body.project.progress_percentage).toBe(0);

      // Priya marks task as In Progress
      const statusRes1 = await request(app)
        .patch(`/api/tasks/${qaTaskId}/status`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ status: 'In Progress' });
      expect(statusRes1.status).toBe(200);

      // Priya marks task as Completed -> 1 of 1 task completed = 100%
      const statusRes2 = await request(app)
        .patch(`/api/tasks/${qaTaskId}/status`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ status: 'Completed' });
      expect(statusRes2.status).toBe(200);
      expect(statusRes2.body.projectProgress).toBe(100);

      projRes = await request(app)
        .get(`/api/projects/${qaProjectId}`)
        .set('Authorization', `Bearer ${newStudentToken}`);
      expect(projRes.body.project.progress_percentage).toBe(100);
    });

    it('QA-MILE-01: Leader creates and completes project milestone checkpoint', async () => {
      const createRes = await request(app)
        .post(`/api/projects/${qaProjectId}/milestones`)
        .set('Authorization', `Bearer ${newStudentToken}`)
        .send({
          title: 'Autonomous Swarm Simulation Sign-off',
          description: 'Validate Gazebo collision-avoidance under heavy turbulence.',
          target_date: '2026-10-30',
          status: 'Upcoming'
        });

      expect(createRes.status).toBe(201);
      qaMilestoneId = createRes.body.milestoneId;

      // Update milestone to Completed
      const updateRes = await request(app)
        .put(`/api/milestones/${qaMilestoneId}`)
        .set('Authorization', `Bearer ${newStudentToken}`)
        .send({
          status: 'Completed'
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.success).toBe(true);
    });

    it('QA-LEAD-01: Prevent removing the current project leader from team', async () => {
      const res = await request(app)
        .delete(`/api/projects/${qaProjectId}/members/${newStudentId}`)
        .set('Authorization', `Bearer ${newStudentToken}`);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/cannot remove the project leader/i);
    });

    it('QA-LEAD-02: Transfer leadership to another member and verify role inversion', async () => {
      // Rohan transfers leadership to Priya (id=5)
      const res = await request(app)
        .patch(`/api/projects/${qaProjectId}/transfer-leadership`)
        .set('Authorization', `Bearer ${newStudentToken}`)
        .send({
          new_leader_id: 5
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify in project details
      const projRes = await request(app)
        .get(`/api/projects/${qaProjectId}`)
        .set('Authorization', `Bearer ${memberToken}`);

      expect(projRes.body.project.leader_id).toBe(5);

      // Verify member roles
      const members = projRes.body.project.members;
      const priya = members.find(m => m.user_id === 5);
      const rohan = members.find(m => m.user_id === newStudentId);

      expect(priya.project_role).toBe('Project Leader');
      expect(rohan.project_role).toBe('Core Developer');
    });
  });

  // ==========================================
  // ROLE 3: FACULTY COORDINATOR WORKFLOWS
  // ==========================================
  describe('Role 3: Faculty Coordinator Evaluations & RBAC Security', () => {
    it('QA-REV-01: Reject faculty review with rating outside 1–5 scale', async () => {
      const res = await request(app)
        .post(`/api/projects/${qaProjectId}/reviews`)
        .set('Authorization', `Bearer ${facultyToken}`)
        .send({
          rating: 7, // Invalid: exceeds 5
          status: 'Approved',
          comments: 'Exceeds maximum rating bounds.'
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/between 1 and 5/i);
    });

    it('QA-REV-02: Reject faculty review with empty comments', async () => {
      const res = await request(app)
        .post(`/api/projects/${qaProjectId}/reviews`)
        .set('Authorization', `Bearer ${facultyToken}`)
        .send({
          rating: 4,
          status: 'Approved',
          comments: '   ' // Empty whitespace
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/comments are required/i);
    });

    it('QA-REV-03: Student cannot submit faculty reviews (RBAC protection)', async () => {
      const res = await request(app)
        .post(`/api/projects/${qaProjectId}/reviews`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({
          rating: 5,
          status: 'Approved',
          comments: 'Students cannot grade their own projects!'
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/forbidden|access restricted/i);
    });

    it('QA-REV-04: Assigned Faculty successfully submits evaluation review', async () => {
      const res = await request(app)
        .post(`/api/projects/${qaProjectId}/reviews`)
        .set('Authorization', `Bearer ${facultyToken}`)
        .send({
          status: 'Approved',
          rating: 5,
          comments: 'Impressive mathematical formulation of the Kalman filter. Approved for hardware flight trials.'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.reviewId).toBeDefined();

      // Verify review recorded in project details
      const projRes = await request(app)
        .get(`/api/projects/${qaProjectId}`)
        .set('Authorization', `Bearer ${facultyToken}`);

      expect(projRes.body.project.reviews.length).toBeGreaterThan(0);
      expect(projRes.body.project.reviews[0].rating).toBe(5);
    });
  });

  // ==========================================
  // ROLE 4: ADMINISTRATOR GOVERNANCE & OPERATIONS
  // ==========================================
  describe('Role 4: Administrator User Governance, Analytics & System Safety', () => {
    it('QA-ADMIN-01: Non-admin student cannot access user management (RBAC protection)', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${memberToken}`);

      // Students should not be able to list all users without auth, or if permitted for dropdowns, cannot toggle status
      const toggleRes = await request(app)
        .patch('/api/users/5/status')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ status: 'inactive' });

      expect(toggleRes.status).toBe(403);
      expect(toggleRes.body.success).toBe(false);
    });

    it('QA-ADMIN-02: Admin creates new faculty mentor account', async () => {
      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Dr. Ramesh Chandran',
          email: 'ramesh.chandran@cipms.edu',
          password: 'Password@123',
          role: 'faculty',
          department: 'Computer Science & Engineering'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.user.role).toBe('faculty');
    });

    it('QA-ADMIN-03: Admin cannot deactivate their own administrator account', async () => {
      // Find admin's user id from me check
      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${adminToken}`);

      const adminId = meRes.body.user.id;

      const res = await request(app)
        .patch(`/api/users/${adminId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'inactive' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/cannot deactivate your own account/i);
    });

    it('QA-ADMIN-04: Admin deactivates student account and verifies login lockout', async () => {
      // Deactivate Rohan Deshmukh
      const deactRes = await request(app)
        .patch(`/api/users/${newStudentId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'inactive' });

      expect(deactRes.status).toBe(200);

      // Attempt login as Rohan -> should be blocked with 403 Forbidden
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'rohan.deshmukh@cipms.edu',
          password: 'Password@123'
        });

      expect(loginRes.status).toBe(403);
      expect(loginRes.body.success).toBe(false);
      expect(loginRes.body.message).toMatch(/deactivated/i);

      // Reactivate account for clean state
      const reactRes = await request(app)
        .patch(`/api/users/${newStudentId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'active' });
      expect(reactRes.status).toBe(200);
    });

    it('QA-ADMIN-05: Admin performs atomic cascade deletion of project', async () => {
      const deleteRes = await request(app)
        .delete(`/api/projects/${qaProjectId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(deleteRes.status).toBe(200);
      expect(deleteRes.body.success).toBe(true);

      // Verify project is removed
      const checkRes = await request(app)
        .get(`/api/projects/${qaProjectId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(checkRes.status).toBe(404);

      // Verify cascade: tasks associated with project are deleted
      const taskCheckRes = await request(app)
        .get(`/api/tasks/${qaTaskId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(taskCheckRes.status).toBe(404);
    });
  });

  // ==========================================
  // NOTIFICATIONS & DEADLINE DISPATCHER
  // ==========================================
  describe('Notifications Management & Read Receipts', () => {
    it('QA-NOTIF-01: User fetches notifications and marks them as read', async () => {
      const res = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${memberToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.notifications)).toBe(true);

      if (res.body.notifications.length > 0) {
        qaNotificationId = res.body.notifications[0].id;

        // Mark single notification as read
        const readRes = await request(app)
          .patch(`/api/notifications/${qaNotificationId}/read`)
          .set('Authorization', `Bearer ${memberToken}`);

        expect(readRes.status).toBe(200);
        expect(readRes.body.success).toBe(true);
      }

      // Mark all notifications as read
      const readAllRes = await request(app)
        .patch('/api/notifications/read-all')
        .set('Authorization', `Bearer ${memberToken}`);

      expect(readAllRes.status).toBe(200);
      expect(readAllRes.body.success).toBe(true);
    });
  });
});
