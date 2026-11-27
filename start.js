const { spawn } = require('child_process');
const path = require('path');

const publicPort = process.env.PORT || '3000';
const backendPort = process.env.BACKEND_PORT || '5001';

console.log('====================================================');
console.log('🏛️  HeritageConnect Unified Production Server');
console.log(`🌐 Public Web Port (Next.js): ${publicPort}`);
console.log(`⚙️  Internal Backend Port:     ${backendPort}`);
console.log('====================================================');

// 1. Launch Backend (Express API)
const backend = spawn('node', ['src/server.js'], {
  cwd: path.join(__dirname, 'backend'),
  env: {
    ...process.env,
    PORT: backendPort,
    NODE_ENV: process.env.NODE_ENV || 'production',
  },
  stdio: 'inherit',
});

// 2. Launch Frontend (Next.js)
const frontend = spawn('npx', ['next', 'start', '-p', publicPort], {
  cwd: path.join(__dirname, 'frontend'),
  env: {
    ...process.env,
    PORT: publicPort,
    BACKEND_PORT: backendPort,
    NODE_ENV: process.env.NODE_ENV || 'production',
  },
  stdio: 'inherit',
  shell: true,
});

let shuttingDown = false;
function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log('\n[System] Stopping HeritageConnect services...');
  try {
    if (backend && !backend.killed) backend.kill('SIGTERM');
  } catch (err) {}
  try {
    if (frontend && !frontend.killed) frontend.kill('SIGTERM');
  } catch (err) {}
  setTimeout(() => process.exit(exitCode), 1000);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

backend.on('exit', (code) => {
  if (code !== 0 && !shuttingDown) {
    console.error(`[Backend] Process exited unexpectedly with code ${code}`);
    shutdown(code || 1);
  }
});

frontend.on('exit', (code) => {
  if (code !== 0 && !shuttingDown) {
    console.error(`[Frontend] Process exited unexpectedly with code ${code}`);
    shutdown(code || 1);
  }
});
