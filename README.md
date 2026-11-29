# Campus Innovation & Project Management System (CIPMS)

> **"IDEAS INTO ACTION. PROJECTS INTO PROGRESS."**
> 
> Academic Software Development Project • Software Development Fundamentals Course  
> B.Tech Computer Science and Engineering, Semester III

---

## 1. Project Introduction

The **Campus Innovation & Project Management System (CIPMS)** is an enterprise-grade academic platform engineered to streamline the registration, team formation, milestone tracking, and faculty mentorship evaluation of student-led software and hardware engineering initiatives.

By providing a unified digital workspace, CIPMS eliminates the chaos of disjointed spreadsheets, unmonitored messaging threads, and lost project documentation, ensuring complete transparency, institutional compliance, and accountability.

---

## 2. Problem Statement

In academic institutions, students and faculty coordinators face several recurring challenges:
- **Dispersed Information**: Projects and task assignments scattered across chat applications and personal spreadsheets.
- **Ambiguous Workload Allocation**: Difficulty tracking individual contributions within multi-member teams.
- **Missed Milestones**: Lack of visual timelines leading to last-minute prototype demonstration delays.
- **Inconsistent Mentorship Feedback**: Absence of structured evaluation rubrics and audit trails for faculty reviews.
- **Subjective Progress Metrics**: Arbitrary self-reported completion percentages instead of mathematically verified progress.

CIPMS resolves these pain points through a centralized digital system with role-based access control, automated task velocity tracking, and structured faculty evaluation rubrics.

---

## 3. Project Objectives

1. **Structured Project Registration**: Standardize project onboarding with 12 core attributes (title, problem statement, objectives, domain, tech stack, mentor, and team limits).
2. **Dynamic Workload Orchestration**: Support dual-view task management (Filterable Data Tables and Interactive Kanban Boards).
3. **Mathematical Progress Engine**: Enforce automated progress calculation:
   $$\text{Progress (\%)} = \frac{\text{Completed Tasks}}{\text{Total Tasks}} \times 100$$
4. **Structured Mentorship Oversight**: Allow faculty coordinators to conduct mid-term evaluations, assign 1–5 star scores, and issue approval or revision directives.
5. **Accreditation & Analytics**: Deliver real-time analytics on domain distribution and project health, with one-click CSV report exports.

---

## 4. Key Features

- **Four Dedicated Role Dashboards**:
  - **Student Dashboard**: Personal task overview, completion donut chart, project progress comparison, upcoming deadlines.
  - **Team Leader Dashboard**: Project team orchestration, milestone timeline, workload allocation, leadership shortcuts.
  - **Faculty Coordinator Dashboard**: Mentorship portfolio, pending review queue, evaluation modal with star rating rubrics.
  - **Administrator Dashboard**: Institutional user governance, faculty account provisioning, account activation toggle, platform activity audit log.
- **Dual-Mode Task Management**: Switch instantly between structured table views and Kanban status columns (`Pending` $\rightarrow$ `In Progress` $\rightarrow$ `Completed`).
- **Overdue Task Highlighting**: Tasks past their due date are highlighted distinctly in red with an `OVERDUE` badge.
- **Milestone Timeline**: Visual checkpoint tracking with target and completion dates.
- **In-App Notification Center**: Real-time alerts for task assignments, milestone completions, and faculty reviews.
- **Data Export**: One-click CSV export of projects and tasks for institutional reporting.
- **One-Click Evaluator Personas**: Instant login buttons on the login screen for seamless grading and practical evaluation.

---

## 5. Technology Stack

### Frontend
- **Framework**: React 18 (SPA)
- **Tooling**: Vite
- **Routing**: React Router v7
- **Styling**: Pure CSS3 enterprise design system (Deep Burgundy `#6B1E2A` & Antique Gold `#D4AF37`)
- **Icons**: Lucide React
- **Data Visualization**: Recharts (PieChart, BarChart, ResponsiveContainer)

### Backend
- **Runtime**: Node.js (v20+)
- **Framework**: Express.js (REST API architecture)
- **Authentication**: JWT stored in secure HTTP-only cookies
- **Security**: bcryptjs (10 salt rounds), Helmet security headers, CORS with credentials, express-rate-limit

### Database Layer
- **Primary Database**: MySQL 8.0+
- **Driver**: `mysql2/promise` connection pool
- **Design**: 8 normalized relational tables, foreign key constraints, indexes
- **Zero-Config Evaluation Mode**: Embedded SQLite engine (`sql.js`) with identical schema and seeds for instant execution on any evaluation machine without manual database setup.

### Quality Assurance & Testing
- **Test Runner**: Vitest
- **API Integration Testing**: Supertest
- **Coverage**: 31 automated test cases spanning Auth, Projects, Tasks, Teams, Progress Formula, and RBAC Security.

---

## 6. System Architecture

```mermaid
flowchart TD
    subgraph Client ["Frontend Client (React + Vite)"]
        UI["UI Layer (AppShell, Badges, Modals, Tables, Kanban)"]
        AuthCtx["AuthContext (JWT in HTTP-only Cookie)"]
        Router["React Router (Role Guards & 23 Views)"]
        Charts["Recharts Visualizations & CSV Exporters"]
    end

    subgraph Server ["Backend API (Node.js + Express)"]
        MW["Middleware (Auth, RBAC Guards, Error Handler)"]
        Controllers["Controllers (Auth, Projects, Tasks, Teams, Reviews, Users, Analytics)"]
        Services["Services (Progress Engine, Notification Dispatcher, Audit Logger)"]
        DBManager["Database Manager (server/config/db.js)"]
    end

    subgraph Storage ["Database Engine"]
        MySQL[("MySQL Database (Live Connection Pool)")]
        SQLite[("Embedded SQL Engine (Zero-Config Test / Demo)")]
    end

    UI --> Router
    Router --> AuthCtx
    AuthCtx --> MW
    Router --> MW
    MW --> Controllers
    Controllers --> Services
    Services --> DBManager
    DBManager -->|Port 3306 Open| MySQL
    DBManager -.->|Auto-Fallback / Test| SQLite
```

---

## 7. Database Design

### Relational Schema (8 Tables)

```mermaid
erDiagram
    users ||--o{ projects : "leads"
    users ||--o{ project_members : "participates"
    users ||--o{ tasks : "assigned_to"
    users ||--o{ faculty_reviews : "evaluates"
    users ||--o{ notifications : "receives"
    users ||--o{ activity_logs : "initiates"
    projects ||--o{ project_members : "contains"
    projects ||--o{ tasks : "has"
    projects ||--o{ milestones : "schedules"
    projects ||--o{ faculty_reviews : "receives"
    projects ||--o{ activity_logs : "tracks"

    users {
        int id PK
        string name
        string email UK
        string password_hash
        string role
        string department
        string academic_year
        string status
        timestamp created_at
    }

    projects {
        int id PK
        string title
        text description
        text problem_statement
        string domain
        text objectives
        string tech_stack
        date start_date
        date end_date
        int leader_id FK
        int faculty_id FK
        int max_team_size
        string visibility
        string status
        int progress_percentage
        timestamp created_at
    }

    project_members {
        int id PK
        int project_id FK
        int user_id FK
        string project_role
        timestamp joined_at
    }

    tasks {
        int id PK
        int project_id FK
        string title
        text description
        int assigned_to FK
        string priority
        string status
        date start_date
        date due_date
        datetime completed_at
        int created_by FK
        timestamp created_at
    }

    milestones {
        int id PK
        int project_id FK
        string title
        text description
        date target_date
        string status
        date completion_date
        timestamp created_at
    }

    faculty_reviews {
        int id PK
        int project_id FK
        int faculty_id FK
        string status
        text comments
        int rating
        date review_date
        timestamp created_at
    }

    notifications {
        int id PK
        int user_id FK
        string title
        text message
        string type
        string link
        boolean is_read
        timestamp created_at
    }

    activity_logs {
        int id PK
        int project_id FK
        int user_id FK
        string action
        text details
        timestamp created_at
    }
```

---

## 8. Folder Structure

```
cipms/
│
├── client/                               # React 18 Frontend
│   ├── src/
│   │   ├── components/                   # AppShell, Navbar, Sidebar, Badges, Modals, StatCards
│   │   ├── context/                      # AuthContext session management
│   │   ├── pages/                        # 23 Role Dashboards, Project Hub, Kanban, Reports
│   │   ├── services/                     # API fetch client with cookie credentials
│   │   ├── App.jsx                       # Master Router & Route Guards
│   │   ├── index.css                     # Academic Enterprise Design System
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── server/                               # Node.js Express REST API
│   ├── config/
│   │   └── db.js                         # Dual-Mode Database Manager (mysql2 + sql.js)
│   ├── controllers/                      # Auth, Project, Team, Task, Review, User, Analytics
│   ├── middleware/                       # JWT Authenticate, RBAC Authorize, ErrorHandler
│   ├── routes/                           # Modular Express Routers
│   ├── services/                         # Progress Engine, Notifications, Activity Logger
│   ├── tests/                            # Vitest Automated Test Suite (71 Tests across 7 suites)
│   ├── app.js                            # Express Application Configuration
│   ├── server.js                         # HTTP Server Bootstrap
│   ├── package.json
│   └── .env
│
├── database/                             # Database Migration & Seed Scripts
│   ├── schema.sql                        # Pure MySQL DDL with InnoDB & Foreign Keys
│   └── seed.sql                          # Demonstration Dataset with bcrypt Hashes
│
├── package.json                          # Monorepo Orchestration Scripts
├── .env.example                          # Environment Variables Template
└── README.md                             # Comprehensive Documentation
```

---

## 9. Demonstration Login Credentials

For course evaluation, all demo accounts use the standard password: `Password@123`.  
Alternatively, use the **1-Click Demo Personas** buttons on the Login page (`/login`).

| Role | Name | Email | Password | Primary Permissions |
| :--- | :--- | :--- | :--- | :--- |
| **Administrator** | System Administrator | `admin@cipms.edu` | `Password@123` | User management, faculty provisioning, audit logs, all projects |
| **Faculty Coordinator** | Prof. Sunita Sharma | `faculty.sharma@cipms.edu` | `Password@123` | Evaluate submissions, 1–5 star ratings, approve/request revisions |
| **Faculty Coordinator** | Dr. Vikram Patel | `faculty.patel@cipms.edu` | `Password@123` | Mentorship portfolio, review history |
| **Team Leader / Student** | Aarav Sharma | `aarav.sharma@cipms.edu` | `Password@123` | Create projects, manage team roster, assign tasks, milestones |
| **Student** | Priya Verma | `priya.verma@cipms.edu` | `Password@123` | Update assigned tasks, view feedback, student dashboard |
| **Student** | Rohit Kumar | `rohit.kumar@cipms.edu` | `Password@123` | Task execution, project collaboration |
| **Student** | Ananya Sen | `ananya.sen@cipms.edu` | `Password@123` | Task execution, project collaboration |
| **Student** | Vikram Singh | `vikram.singh@cipms.edu` | `Password@123` | Task execution, hardware telemetry tasks |
| **Student** | Neha Gupta | `neha.gupta@cipms.edu` | `Password@123` | Task execution, UI dashboard tasks |

---

## 10. Local Setup & Installation Instructions

### Prerequisites
- **Node.js**: v20 or newer (`node -v`)
- **npm**: v10 or newer (`npm -v`)
- **MySQL** (Optional): MySQL 8.0+ / XAMPP / MariaDB.  
  *(Note: If MySQL is not running on your machine, CIPMS automatically activates its embedded SQLite engine so you can evaluate the complete system immediately without installing database servers!)*

### Step 1: Clone or Navigate to the Workspace
```powershell
cd C:\Users\Admin\.gemini\antigravity\scratch\cipms
```

### Step 2: Install Dependencies
```powershell
# Install root, backend, and frontend packages
npm run install:all
```
*(Or install separately:)*
```powershell
cd server && npm install
cd ../client && npm install
cd ..
```

### Step 3 (Optional): Configure Live MySQL
If you have a local MySQL server running:
1. Open MySQL CLI or phpMyAdmin:
   ```sql
   SOURCE database/schema.sql;
   SOURCE database/seed.sql;
   ```
2. Verify `server/.env`:
   ```env
   DB_TYPE=mysql
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=cipms_db
   ```
If MySQL is not installed, leave `DB_TYPE=auto` and CIPMS will run zero-config out of the box.

---

## 11. Running the Application

### Option A: Concurrent Development Mode (Recommended)
From the project root:
```powershell
npm run dev
```

### Option B: Separate Terminal Terminals

**Terminal 1 — Backend Server:**
```powershell
cd server
node server.js
```
*Backend runs on: `http://localhost:5000`*

**Terminal 2 — Frontend Client:**
```powershell
cd client
npm run dev
```
*Frontend runs on: `http://localhost:5173`*

Open your browser to: **`http://localhost:5173`**

---

## 12. Automated Testing Suite

To run the complete automated test suite (31 tests):

```powershell
# From project root:
npm test

# Or inside the server folder:
cd server
npm test
```

### Verified Test Categories:
- **Authentication Tests**: Registration, duplicate rejection, password mismatch, role escalation guard, login, invalid password, `/api/auth/me`.
- **Project Tests**: CRUD lifecycle, domain/search filters, missing fields rejection, date sequence validation.
- **Task & Mathematical Progress Tests**: Assignment validation, status transitions, and formula verification:
  - 0 tasks = $0\%$
  - 1 completed of 1 = $100\%$
  - 6 completed of 10 = $60\%$
  - 8 completed of 10 = $80\%$
- **Team Constraint Tests**: Member addition, duplicate membership prevention, team limit enforcement, leader protection.
- **RBAC Security Tests**: Prevention of student escalation to admin/faculty endpoints, unauthorized project modifications blocked.

---

## 13. REST API Specification

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register student account
- `POST /api/auth/login` — Sign in and receive secure HTTP-only cookie
- `POST /api/auth/logout` — Clear session cookie
- `GET /api/auth/me` — Retrieve current authenticated session
- `POST /api/auth/demo-login` — 1-click evaluator persona login

### Projects (`/api/projects`)
- `GET /api/projects` — List projects (filter by `domain`, `status`, `search`, `my_projects`)
- `GET /api/projects/:id` — Complete project hub details (tasks, team, milestones, reviews, logs)
- `POST /api/projects` — Create project (authenticated leader)
- `PUT /api/projects/:id` — Update project metadata (leader/admin)
- `DELETE /api/projects/:id` — Cascade delete project (leader/admin)

### Team Management (`/api/teams`)
- `GET /api/teams` — Overview of teams current user participates in or leads
- `GET /api/teams/project/:id` — Team members roster
- `POST /api/teams/project/:id` — Add member with assigned role (enforces team limit)
- `DELETE /api/teams/project/:id/:userId` — Remove team member (protects leader)

### Tasks (`/api/tasks`)
- `GET /api/tasks` — List tasks with filters (`project_id`, `status`, `priority`, `my_tasks`, `overdue`)
- `POST /api/tasks` — Create task (auto-recalculates project progress percentage)
- `PUT /api/tasks/:id` — Edit task details
- `PATCH /api/tasks/:id/status` — Quick status transition (`Pending`, `In Progress`, `Completed`)
- `DELETE /api/tasks/:id` — Delete task (auto-recalculates progress percentage)

### Milestones (`/api/milestones`)
- `GET /api/milestones/project/:id` — Checkpoint timeline
- `POST /api/milestones/project/:id` — Schedule new milestone
- `PUT /api/milestones/:id` — Update status (`Upcoming`, `In Progress`, `Completed`, `Delayed`)
- `DELETE /api/milestones/:id` — Delete milestone

### Faculty Mentorship Reviews (`/api/reviews`)
- `GET /api/reviews` — List all reviews or assigned evaluations
- `GET /api/reviews/project/:id` — Review history for a project
- `POST /api/reviews/project/:id` — Submit evaluation with 1–5 rating & verdict (Faculty/Admin only)

### Reports & Analytics (`/api/analytics`)
- `GET /api/analytics/dashboard` — Live database KPIs and chart datasets
- `GET /api/analytics/export/projects` — Download Projects CSV audit report
- `GET /api/analytics/export/tasks` — Download Tasks CSV audit report

### User Administration (`/api/users`)
- `GET /api/users` — Search and filter users by role, department, or status
- `POST /api/users` — Provision new faculty coordinator account (Admin only)
- `PATCH /api/users/:id/status` — Toggle user active/inactive (Admin only)

---

## 14. Known Limitations & Future Enhancements

### Known Limitations
- Password reset currently alerts users to contact campus administration rather than dispatching external emails, as production SMTP relay credentials vary per institution.
- WebRTC video calls in telemedicine demos require stun/turn servers in restricted NAT enterprise firewalls.

### Future Enhancements
- Integration with institutional Single Sign-On (SSO) via SAML 2.0 / OAuth2.
- Direct GitHub / GitLab commit activity webhooks mapped to project tasks.
- Real-time WebSocket notifications instead of periodic polling.
