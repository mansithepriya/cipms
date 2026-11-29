const app = require('./app');
const { initDatabase, getIsMySQL } = require('./config/db');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await initDatabase();
    const isMySQL = getIsMySQL();

    const server = app.listen(PORT, () => {
      console.log('====================================================');
      console.log('  CAMPUS INNOVATION & PROJECT MANAGEMENT SYSTEM');
      console.log('  "IDEAS INTO ACTION. PROJECTS INTO PROGRESS."');
      console.log('====================================================');
      console.log(`✓ Backend REST API running on: http://localhost:${PORT}`);
      console.log(`✓ Active Database Engine: ${isMySQL ? 'MySQL (Live Connection Pool)' : 'Embedded SQLite Engine (Zero-Config Test/Demo)'}`);
      console.log(`✓ Health Endpoint: http://localhost:${PORT}/api/health`);
      console.log('====================================================');
    });

    return server;
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { startServer };
