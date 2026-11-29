const mysql = require('mysql2/promise');
const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

let pool = null;
let sqliteDb = null;
let isMySQL = false;
let initPromise = null;

const schemaPath = path.resolve(__dirname, '../../database/schema.sql');
const seedPath = path.resolve(__dirname, '../../database/seed.sql');

async function checkMySQLAvailable() {
  const host = process.env.DB_HOST || 'localhost';
  const port = parseInt(process.env.DB_PORT || '3306', 10);
  const net = require('net');
  
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(800);
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.on('error', () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, host);
  });
}

const SQLITE_SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student',
    department TEXT NOT NULL DEFAULT 'Computer Science & Engineering',
    academic_year TEXT NOT NULL DEFAULT '3rd Year',
    status TEXT NOT NULL DEFAULT 'active',
    avatar_url TEXT DEFAULT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    problem_statement TEXT NOT NULL,
    domain TEXT NOT NULL,
    objectives TEXT NOT NULL,
    tech_stack TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    leader_id INTEGER NOT NULL,
    faculty_id INTEGER DEFAULT NULL,
    max_team_size INTEGER NOT NULL DEFAULT 4,
    visibility TEXT NOT NULL DEFAULT 'public',
    status TEXT NOT NULL DEFAULT 'in_progress',
    progress_percentage INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (leader_id) REFERENCES users(id),
    FOREIGN KEY (faculty_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS project_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    project_role TEXT NOT NULL DEFAULT 'Team Member',
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(project_id, user_id),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    assigned_to INTEGER NOT NULL,
    priority TEXT NOT NULL DEFAULT 'Medium',
    status TEXT NOT NULL DEFAULT 'Pending',
    start_date TEXT DEFAULT NULL,
    due_date TEXT NOT NULL,
    completed_at DATETIME DEFAULT NULL,
    created_by INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_to) REFERENCES users(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS milestones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    target_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Upcoming',
    completion_date TEXT DEFAULT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS faculty_reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    faculty_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pending Review',
    comments TEXT NOT NULL,
    rating INTEGER DEFAULT 4,
    review_date TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (faculty_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'system',
    link TEXT DEFAULT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER DEFAULT NULL,
    user_id INTEGER NOT NULL,
    action TEXT NOT NULL,
    details TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_projects_domain ON projects(domain);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
`;

function parseInsertStatements(seedSql) {
  // Extract all INSERT INTO ... statements
  const clean = seedSql.replace(/--.*$/gm, '');
  const statements = [];
  const regex = /INSERT\s+INTO\s+[\s\S]*?;/gi;
  let match;
  while ((match = regex.exec(clean)) !== null) {
    let stmt = match[0].trim();
    // In SQLite, convert TRUE/FALSE to 1/0
    stmt = stmt.replace(/\bTRUE\b/gi, '1').replace(/\bFALSE\b/gi, '0');
    statements.push(stmt);
  }
  return statements;
}

async function initSqliteEngine() {
  const SQL = await initSqlJs();
  sqliteDb = new SQL.Database();

  // Create SQLite Schema
  sqliteDb.run(SQLITE_SCHEMA);

  // Execute Seed Inserts
  if (fs.existsSync(seedPath)) {
    const seedSql = fs.readFileSync(seedPath, 'utf8');
    const insertStatements = parseInsertStatements(seedSql);
    for (const stmt of insertStatements) {
      try {
        sqliteDb.run(stmt);
      } catch (err) {
        console.warn('Seed insert note:', err.message);
      }
    }
  }

  isMySQL = false;
  console.log('✓ Database initialized in embedded SQLite mode (Zero-config / Automated Test Ready)');
}

async function initDatabase() {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    // In test environment, default to self-contained embedded SQLite database
    if (process.env.NODE_ENV === 'test' && !process.env.FORCE_MYSQL_TEST) {
      await initSqliteEngine();
      return;
    }

    const dbType = (process.env.DB_TYPE || 'auto').toLowerCase();
    
    if (dbType === 'mysql' || dbType === 'auto') {
      const canConnect = await checkMySQLAvailable();
      if (canConnect) {
        try {
          pool = mysql.createPool({
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '3306', 10),
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'cipms_db',
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0,
            multipleStatements: true
          });

          await pool.query('SELECT 1');

          // Verify if tables exist; if not, initialize schema and seed
          try {
            const [tables] = await pool.query("SHOW TABLES LIKE 'users'");
            if (tables.length === 0) {
              console.log('Initializing MySQL schema and seed data...');
              if (fs.existsSync(schemaPath)) {
                const schemaSql = fs.readFileSync(schemaPath, 'utf8');
                await pool.query(schemaSql);
              }
              if (fs.existsSync(seedPath)) {
                const seedSql = fs.readFileSync(seedPath, 'utf8');
                await pool.query(seedSql);
              }
              console.log('✓ MySQL schema and seed data initialized successfully.');
            }
          } catch (initErr) {
            console.warn('MySQL schema check warning:', initErr.message);
          }

          isMySQL = true;
          console.log(`✓ Database connected to MySQL at ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || '3306'}`);
          return;
        } catch (err) {
          console.warn('MySQL connection failed, falling back to embedded database:', err.message);
        }
      }
    }

    await initSqliteEngine();
  })();

  return initPromise;
}

async function query(sql, params = []) {
  await initDatabase();

  if (isMySQL && pool) {
    return await pool.query(sql, params);
  }

  const normalizedSql = sql.trim();
  const isSelect = /^(SELECT|PRAGMA)/i.test(normalizedSql);

  const cleanParams = params.map(p => {
    if (typeof p === 'boolean') return p ? 1 : 0;
    if (p === undefined) return null;
    return p;
  });

  try {
    if (isSelect) {
      const stmt = sqliteDb.prepare(normalizedSql);
      stmt.bind(cleanParams);
      const rows = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject());
      }
      stmt.free();
      return [rows, []];
    } else {
      sqliteDb.run(normalizedSql, cleanParams);
      const lastIdRes = sqliteDb.exec('SELECT last_insert_rowid() AS id');
      const insertId = lastIdRes.length > 0 && lastIdRes[0].values.length > 0 ? lastIdRes[0].values[0][0] : 0;
      const changesRes = sqliteDb.exec('SELECT changes() AS affected');
      const affectedRows = changesRes.length > 0 && changesRes[0].values.length > 0 ? changesRes[0].values[0][0] : 0;

      return [{ insertId, affectedRows }, []];
    }
  } catch (err) {
    console.error('SQL Error in query:', normalizedSql, 'Params:', cleanParams, 'Error:', err.message);
    throw err;
  }
}

async function getConnection() {
  await initDatabase();
  if (isMySQL && pool) {
    const conn = await pool.getConnection();
    return {
      query: (sql, params) => conn.query(sql, params),
      beginTransaction: () => conn.beginTransaction(),
      commit: () => conn.commit(),
      rollback: () => conn.rollback(),
      release: () => conn.release()
    };
  }

  return {
    query: (sql, params) => query(sql, params),
    beginTransaction: () => query('BEGIN TRANSACTION'),
    commit: () => query('COMMIT'),
    rollback: () => query('ROLLBACK'),
    release: () => {}
  };
}

module.exports = {
  initDatabase,
  query,
  getConnection,
  getIsMySQL: () => isMySQL
};
