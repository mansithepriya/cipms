-- ========================================================
-- Campus Innovation & Project Management System (CIPMS)
-- Demonstration Dataset Seed Script (MySQL 8.0+)
-- Default Password for all seed users: Password@123
-- Hash: $2a$10$8vF5Q1Y6Y6zX5.eQ7A4s1OQoYn/M2fL5mC5D.9t2X2j7x/C1r2w4q
-- (Generated using bcryptjs with 10 salt rounds)
-- ========================================================

USE cipms_db;

-- Clear existing data in reverse order of foreign keys
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE activity_logs;
TRUNCATE TABLE notifications;
TRUNCATE TABLE faculty_reviews;
TRUNCATE TABLE milestones;
TRUNCATE TABLE tasks;
TRUNCATE TABLE project_members;
TRUNCATE TABLE projects;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Insert Users (1 Admin, 2 Faculty, 1 Team Leader, 5 Students)
-- Password for all accounts is: Password@123
INSERT INTO users (id, name, email, password_hash, role, department, academic_year, status) VALUES
(1, 'System Administrator', 'admin@cipms.edu', '$2b$10$wvp6GuGh6HUF/fTWUhQyiuzafzPrGPYfrZMLdI7YdExNPLvbBes96', 'admin', 'Computer Science & Engineering', 'Faculty / Staff', 'active'),
(2, 'Prof. Sunita Sharma', 'faculty.sharma@cipms.edu', '$2b$10$wvp6GuGh6HUF/fTWUhQyiuzafzPrGPYfrZMLdI7YdExNPLvbBes96', 'faculty', 'Computer Science & Engineering', 'Associate Professor', 'active'),
(3, 'Dr. Vikram Patel', 'faculty.patel@cipms.edu', '$2b$10$wvp6GuGh6HUF/fTWUhQyiuzafzPrGPYfrZMLdI7YdExNPLvbBes96', 'faculty', 'Information Technology', 'HOD & Professor', 'active'),
(4, 'Aarav Sharma', 'aarav.sharma@cipms.edu', '$2b$10$wvp6GuGh6HUF/fTWUhQyiuzafzPrGPYfrZMLdI7YdExNPLvbBes96', 'leader', 'Computer Science & Engineering', '3rd Year (B.Tech)', 'active'),
(5, 'Priya Verma', 'priya.verma@cipms.edu', '$2b$10$wvp6GuGh6HUF/fTWUhQyiuzafzPrGPYfrZMLdI7YdExNPLvbBes96', 'student', 'Computer Science & Engineering', '3rd Year (B.Tech)', 'active'),
(6, 'Rohit Kumar', 'rohit.kumar@cipms.edu', '$2b$10$wvp6GuGh6HUF/fTWUhQyiuzafzPrGPYfrZMLdI7YdExNPLvbBes96', 'student', 'Information Technology', '3rd Year (B.Tech)', 'active'),
(7, 'Ananya Sen', 'ananya.sen@cipms.edu', '$2b$10$wvp6GuGh6HUF/fTWUhQyiuzafzPrGPYfrZMLdI7YdExNPLvbBes96', 'student', 'Computer Science & Engineering', '2nd Year (B.Tech)', 'active'),
(8, 'Vikram Singh', 'vikram.singh@cipms.edu', '$2b$10$wvp6GuGh6HUF/fTWUhQyiuzafzPrGPYfrZMLdI7YdExNPLvbBes96', 'student', 'Electronics & Comm. Eng.', '3rd Year (B.Tech)', 'active'),
(9, 'Neha Gupta', 'neha.gupta@cipms.edu', '$2b$10$wvp6GuGh6HUF/fTWUhQyiuzafzPrGPYfrZMLdI7YdExNPLvbBes96', 'student', 'Computer Science & Engineering', '3rd Year (B.Tech)', 'active');

-- 2. Insert 5 Sample Projects
INSERT INTO projects (id, title, description, problem_statement, domain, objectives, tech_stack, start_date, end_date, leader_id, faculty_id, max_team_size, visibility, status, progress_percentage) VALUES
(1, 'Smart Healthcare Management System', 
    'An automated, unified telemedicine and electronic health record platform designed for university campus clinics and rural primary health centres.',
    'Campus clinics face long wait times, paper-based patient history loss, and delayed emergency response coordination for student health issues.',
    'Healthcare Technology',
    '1. Digitize student medical history with end-to-end security.\n2. Enable instant appointment scheduling with campus medical officers.\n3. Integrate vital alert monitoring and telemedicine triage.',
    'React, Node.js, Express, MySQL, WebRTC, TailwindCSS',
    '2026-08-01', '2026-12-15', 4, 2, 4, 'public', 'in_progress', 60),

(2, 'Campus Sustainability Tracker', 
    'IoT-enabled energy and food waste monitoring dashboard providing real-time carbon footprint metrics across campus hostels and mess facilities.',
    'Unmonitored electricity consumption and cafeteria food wastage cause excessive carbon footprint and high campus operating overheads.',
    'Sustainability',
    '1. Collect real-time energy meter telemetry from hostel sub-stations.\n2. Track daily mess surplus food to coordinate redistribution.\n3. Gamify green credits among student blocks.',
    'React, Python, Express, MySQL, Recharts, MQTT',
    '2026-08-15', '2026-11-30', 5, 2, 4, 'public', 'in_progress', 75),

(3, 'AI-Based Student Assistance Platform', 
    'Intelligent academic copilot providing syllabus-aligned Q&A, laboratory code debugging guidance, and personalized study schedules.',
    'Students struggle with individualized academic queries outside classroom hours, resulting in conceptual backlogs and last-minute exam stress.',
    'Artificial Intelligence and Machine Learning',
    '1. Index CSE department semester curriculum with vector embeddings.\n2. Provide context-aware academic explanations without hallucination.\n3. Deliver adaptive revision schedules based on quiz metrics.',
    'React, Fastify, PyTorch, LangChain, MySQL, TailwindCSS',
    '2026-09-01', '2026-12-20', 6, 3, 5, 'public', 'in_progress', 33),

(4, 'Digital Library Management System', 
    'A high-performance modern digital repository and automated book checkout system with RFID kiosk integration and citation analytics.',
    'Physical library catalogs suffer from checkout bottlenecks, missing book tracking, and insufficient analytics on learning resource utilization.',
    'Education Technology',
    '1. Automate contactless book reservation and return tracking.\n2. Provide unified search across physical books and IEEE/ACM digital journals.\n3. Generate institutional reading trend reports for accreditation.',
    'React, Vite, Node.js, Express, MySQL, Redis',
    '2026-07-15', '2026-10-31', 4, 3, 4, 'public', 'completed', 100),

(5, 'Civic Engagement and Problem-Solving Platform', 
    'A geo-tagged municipal grievance reporting and community resolution system enabling citizens and university researchers to tackle civic civic issues.',
    'Municipal municipal civic complaints (road damage, water leakages, waste piles) lack transparency and community verification channels.',
    'Civic Technology',
    '1. Allow citizens to submit photo-verified civic grievances with GPS coordinates.\n2. Implement algorithmic priority scoring based on public impact.\n3. Provide local municipal wards with transparent resolution analytics.',
    'React, Express, MySQL, Leaflet Maps, Multer',
    '2026-09-10', '2026-12-30', 7, 2, 4, 'public', 'under_review', 50);

-- 3. Insert Project Members
INSERT INTO project_members (project_id, user_id, project_role) VALUES
-- Project 1 (Smart Healthcare)
(1, 4, 'Project Lead & Full-Stack Architect'),
(1, 5, 'Frontend & UX Specialist'),
(1, 8, 'IoT & Sensor Integration Engineer'),

-- Project 2 (Campus Sustainability)
(2, 5, 'Project Lead & Data Analyst'),
(2, 6, 'Backend & Cloud Infrastructure'),
(2, 9, 'UI/UX & Mobile Dashboard'),

-- Project 3 (AI Student Assistance)
(3, 6, 'Project Lead & ML Engineer'),
(3, 7, 'NLP Research & Embeddings'),
(3, 4, 'API & Integration Specialist'),

-- Project 4 (Digital Library)
(4, 4, 'Project Lead & System Architect'),
(4, 6, 'Database Administrator'),
(4, 8, 'Hardware & RFID Protocol Engineer'),

-- Project 5 (Civic Engagement)
(5, 7, 'Project Lead & Full-Stack Dev'),
(5, 9, 'Mobile & Geolocation Engineer');

-- 4. Insert Tasks (Realistic academic distribution: Total = 18 tasks)
INSERT INTO tasks (id, project_id, title, description, assigned_to, priority, status, start_date, due_date, completed_at, created_by) VALUES
-- Project 1 Tasks (5 tasks: 3 completed, 1 in progress, 1 pending => 3/5 = 60%)
(1, 1, 'Design Database Schema for Medical Records', 'Draft relational tables for patients, medical logs, doctors, and appointment slots adhering to HIPAA-style data hygiene.', 4, 'High', 'Completed', '2026-08-05', '2026-08-15', '2026-08-14 16:30:00', 4),
(2, 1, 'Develop Patient Portal Authentication & RBAC', 'Implement secure JWT authentication with password hashing and role-based route guards for medical staff and patients.', 4, 'Critical', 'Completed', '2026-08-16', '2026-08-28', '2026-08-27 18:00:00', 4),
(3, 1, 'Build Responsive Telehealth Video Consultation UI', 'Create appointment lobby, WebRTC video stream view, and prescription pad notes interface in React.', 5, 'Medium', 'Completed', '2026-09-01', '2026-09-18', '2026-09-17 14:15:00', 4),
(4, 1, 'Integrate Vital Signs Bluetooth Telemetry', 'Establish Web Bluetooth protocol listener for pulse oximeter and digital blood pressure cuff data ingestion.', 8, 'High', 'In Progress', '2026-09-20', '2026-11-28', NULL, 4),
(5, 1, 'Conduct End-to-End Clinic Pilot & Penetration Testing', 'Test appointment throughput with campus health dispensary staff and audit API endpoints against OWASP Top 10.', 5, 'Critical', 'Pending', '2026-11-25', '2026-12-10', NULL, 4),

-- Project 2 Tasks (4 tasks: 3 completed, 1 in progress => 3/4 = 75%)
(6, 2, 'Deploy Smart Energy CT Sensors in Hostel Block A', 'Calibrate current transformers and ESP32 MQTT nodes on the 3-phase incoming distribution board.', 6, 'High', 'Completed', '2026-08-20', '2026-09-05', '2026-09-04 11:00:00', 5),
(7, 2, 'Design Mess Food Waste Weighing Station Hardware', 'Assemble strain gauge load cell with digital LCD and tare calibration for cafeteria tray returns.', 5, 'Medium', 'Completed', '2026-09-06', '2026-09-20', '2026-09-19 17:30:00', 5),
(8, 2, 'Develop Real-time Carbon Offset Dashboard UI', 'Render Recharts visual charts comparing daily kilowatt-hour consumption vs green baseline.', 9, 'Low', 'Completed', '2026-09-22', '2026-10-10', '2026-10-09 19:45:00', 5),
(9, 2, 'Build Surplus Food Notification System for NGOs', 'Configure automated SMS/Email trigger when surplus mess meals exceed 25 portions.', 6, 'High', 'In Progress', '2026-10-15', '2026-11-25', NULL, 5),

-- Project 3 Tasks (3 tasks: 1 completed, 1 in progress, 1 pending => 1/3 = 33%)
(10, 3, 'Curate B.Tech Semester III Syllabus Document Corpus', 'Collect verified textbook chapters, professor lecture slides, and tutorial problem sheets in PDF format.', 7, 'Medium', 'Completed', '2026-09-05', '2026-09-25', '2026-09-24 16:00:00', 6),
(11, 3, 'Build Vector Similarity Search API with FAISS', 'Generate embeddings for 1,200 curriculum chunks and expose semantic search endpoint.', 6, 'Critical', 'In Progress', '2026-09-26', '2026-11-26', NULL, 6),
(12, 3, 'Create Interactive Chat & Code Sandbox UI', 'Implement markdown syntax highlighting, copyable code blocks, and chat history drawer.', 4, 'Medium', 'Pending', '2026-11-01', '2026-12-05', NULL, 6),

-- Project 4 Tasks (4 tasks: 4 completed => 4/4 = 100%)
(13, 4, 'Setup High-Availability MySQL Database Schema', 'Design normalized tables for 50,000 book volumes, authors, publishers, and student borrow logs.', 6, 'High', 'Completed', '2026-07-20', '2026-08-05', '2026-08-04 15:00:00', 4),
(14, 4, 'Develop RFID Kiosk Communication Bridge', 'Program serial port driver to read HF RFID smart tags from ISO 15693 readers.', 8, 'Critical', 'Completed', '2026-08-10', '2026-08-30', '2026-08-29 18:20:00', 4),
(15, 4, 'Implement Automated Due Date Overdue Notification Worker', 'Write daily cron job that dispatches polite email and app alerts for pending book returns.', 4, 'Medium', 'Completed', '2026-09-01', '2026-09-15', '2026-09-14 12:00:00', 4),
(16, 4, 'Deploy Web OPAC Search Portal with Faceted Filters', 'Deliver sub-second search with author, year, subject, and shelf rack location visual map.', 4, 'Low', 'Completed', '2026-09-16', '2026-10-15', '2026-10-12 17:00:00', 4),

-- Project 5 Tasks (2 tasks: 1 completed, 1 pending => 1/2 = 50%)
(17, 5, 'Develop Geolocation Photo Upload & Exif Parser', 'Allow users to capture potholes or street hazard photos and extract verified GPS latitude/longitude.', 7, 'High', 'Completed', '2026-09-15', '2026-10-10', '2026-10-08 16:40:00', 7),
(18, 5, 'Build Ward Councillor Resolution Portal', 'Create administrative dashboard for municipal officers to update complaint status with proof of repair.', 9, 'Critical', 'Pending', '2026-10-15', '2026-11-30', NULL, 7);

-- 5. Insert Milestones (6 Milestones across projects)
INSERT INTO milestones (id, project_id, title, description, target_date, status, completion_date) VALUES
(1, 1, 'Architecture & Regulatory Compliance Sign-off', 'Review HIPAA compliance, database ERD, and system design with faculty mentor.', '2026-08-30', 'Completed', '2026-08-28'),
(2, 1, 'Mid-Term Telehealth Prototype Demonstration', 'Live demonstration of video calling and digital prescription generation to the review committee.', '2026-10-15', 'Completed', '2026-10-14'),
(3, 1, 'Campus Clinic Beta Deployment & Load Testing', 'Deployment on university servers and beta testing with 50 student volunteers.', '2026-12-05', 'Upcoming', NULL),
(4, 2, 'Hostel Sensor Grid Deployment', 'Complete hardware installation and wireless telemetry testing across 3 hostel blocks.', '2026-09-25', 'Completed', '2026-09-24'),
(5, 2, 'Institution-Wide Green Week Launch', 'Public rollout of the sustainability leaderboard during Campus Environment Week.', '2026-11-20', 'In Progress', NULL),
(6, 3, 'Embedding Pipeline Benchmark & Accuracy Validation', 'Achieve >85% recall accuracy on Semester III syllabus test benchmark queries.', '2026-11-28', 'In Progress', NULL);

-- 6. Insert Faculty Reviews (4 Reviews)
INSERT INTO faculty_reviews (id, project_id, faculty_id, status, comments, rating, review_date) VALUES
(1, 1, 2, 'Approved', 
    'Excellent progress on the patient portal and data encryption standards. The WebRTC video implementation is responsive and well-architected. Ensure that the Bluetooth sensor synchronization handles disconnection retries gracefully before the final clinic trial.', 
    5, '2026-10-16'),
(2, 2, 2, 'Approved', 
    'The IoT energy dashboard displays clean visualization and reliable MQTT telemetry. Commendable effort in coordinating with hostel wardens for real hardware installation. Proceed with the NGO food dispatch automation.', 
    4, '2026-10-22'),
(3, 3, 3, 'Revision Required', 
    'The initial vector search prototype shows promise, but hallucinations were observed in the Operating Systems thread scheduling queries. Please refine your chunking strategy and add citation grounding to the course textbook before final evaluation.', 
    3, '2026-10-28'),
(4, 4, 3, 'Approved', 
    'Outstanding execution! The automated RFID borrow station and catalog search have completely satisfied all project requirements. Documentation and test suite coverage are exemplary. Ready for course presentation.', 
    5, '2026-10-31');

-- 7. Insert Notifications
INSERT INTO notifications (id, user_id, title, message, type, link, is_read) VALUES
(1, 4, 'Faculty Review Approved', 'Prof. Sunita Sharma has approved the mid-term submission for Smart Healthcare Management System with a 5/5 rating.', 'review', '/projects/1', FALSE),
(2, 4, 'Task Deadline Approaching', 'Task "Deploy Web OPAC Search Portal with Faceted Filters" is scheduled for completion soon.', 'task', '/tasks', TRUE),
(3, 5, 'New Team Member Added', 'Rohit Kumar has joined the Campus Sustainability Tracker engineering team.', 'team', '/projects/2', TRUE),
(4, 6, 'Revision Requested by Faculty', 'Dr. Vikram Patel requested revisions on AI-Based Student Assistance Platform: Refine chunking strategy and citation grounding.', 'review', '/projects/3', FALSE),
(5, 8, 'Task Assigned to You', 'You have been assigned to "Integrate Vital Signs Bluetooth Telemetry" by Aarav Sharma.', 'task', '/tasks', FALSE);

-- 8. Insert Activity Logs
INSERT INTO activity_logs (id, project_id, user_id, action, details) VALUES
(1, 1, 4, 'PROJECT_CREATED', 'Project "Smart Healthcare Management System" registered by Aarav Sharma'),
(2, 1, 4, 'TASK_COMPLETED', 'Aarav Sharma marked task "Design Database Schema for Medical Records" as Completed'),
(3, 1, 2, 'REVIEW_SUBMITTED', 'Prof. Sunita Sharma submitted review evaluation with status "Approved"'),
(4, 2, 5, 'PROJECT_CREATED', 'Project "Campus Sustainability Tracker" registered by Priya Verma'),
(5, 2, 5, 'MEMBER_ADDED', 'Priya Verma added Rohit Kumar to the project team'),
(6, 3, 6, 'PROJECT_CREATED', 'Project "AI-Based Student Assistance Platform" registered by Rohit Kumar'),
(7, 4, 4, 'PROJECT_COMPLETED', 'Project "Digital Library Management System" marked as 100% Completed');
