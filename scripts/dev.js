const { spawn } = require('child_process');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const serverDir = path.join(rootDir, 'server');
const clientDir = path.join(rootDir, 'client');

console.log('====================================================');
console.log('  CAMPUS INNOVATION & PROJECT MANAGEMENT SYSTEM (CIPMS)');
console.log('  "IDEAS INTO ACTION. PROJECTS INTO PROGRESS."');
console.log('====================================================');
console.log('Starting full-stack CIPMS services:');
console.log('  [Backend API] : http://localhost:5000');
console.log('  [Frontend UI] : http://localhost:5173');
console.log('====================================================\n');

// 1. Start Backend API Server
const serverProcess = spawn('node', ['server.js'], {
  cwd: serverDir,
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, PORT: process.env.PORT || '5000' }
});

// 2. Start Frontend Vite Dev Server
const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

const clientProcess = spawn(npmCmd, ['run', 'dev'], {
  cwd: clientDir,
  stdio: 'inherit',
  shell: true
});

function cleanup() {
  console.log('\nGracefully terminating CIPMS services...');
  if (serverProcess && !serverProcess.killed) {
    if (isWindows && serverProcess.pid) {
      spawn('taskkill', ['/pid', serverProcess.pid, '/f', '/t'], { shell: true });
    } else {
      serverProcess.kill('SIGINT');
    }
  }
  if (clientProcess && !clientProcess.killed) {
    if (isWindows && clientProcess.pid) {
      spawn('taskkill', ['/pid', clientProcess.pid, '/f', '/t'], { shell: true });
    } else {
      clientProcess.kill('SIGINT');
    }
  }
  process.exit(0);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
process.on('exit', cleanup);
