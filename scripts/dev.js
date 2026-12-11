const { spawn } = require('node:child_process');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');
const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const procs = [
  spawn(npmCmd, ['--prefix', 'backend', 'run', 'dev'], {
    cwd: rootDir,
    stdio: 'inherit',
    shell: isWin,
  }),
  spawn(npmCmd, ['--prefix', 'frontend', 'run', 'dev'], {
    cwd: rootDir,
    stdio: 'inherit',
    shell: isWin,
  }),
];

function shutdown() {
  for (const p of procs) {
    if (p && !p.killed) {
      p.kill('SIGINT');
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

for (const p of procs) {
  p.on('exit', (code) => {
    if (code && code !== 0) {
      shutdown();
    }
  });
}
