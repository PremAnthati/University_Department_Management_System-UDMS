const { spawn } = require('node:child_process');
const path = require('node:path');

try {
  process.loadEnvFile(path.join(__dirname, '../.env'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

if (process.env.NODE_ENV === 'production' && !process.env.MONGO_URI) {
  throw new Error('MONGO_URI is required in production.');
}

const children = ['admin-module/server.js', 'student-module/server.js', 'gateway.js'].map((file) =>
  spawn(process.execPath, [path.join(__dirname, file)], {
    stdio: 'inherit',
    env: { ...process.env, UDMS_GATEWAY: 'true' },
  })
);

let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill();
}

for (const child of children) {
  child.once('error', () => stop(1));
  child.once('exit', () => stop(1));
}

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
