/**
 * 本地开发：同时启动服务端（3001）与新客户端（8080，代理 /api 与 /socket.io）。
 * 不引入 concurrently 等额外依赖，直接用 child_process。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const children = [];

function run(name, args, extraEnv = {}) {
  const child = spawn(npm, args, {
    cwd: root,
    env: { ...process.env, ...extraEnv },
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
  });
  const prefix = `[${name}]`;
  child.stdout.on('data', d => process.stdout.write(`${prefix} ${d}`));
  child.stderr.on('data', d => process.stderr.write(`${prefix} ${d}`));
  child.on('exit', (code) => {
    console.log(`${prefix} 进程退出（code=${code}）`);
    shutdown();
  });
  children.push(child);
  return child;
}

let stopping = false;
function shutdown() {
  if (stopping) return;
  stopping = true;
  children.forEach(c => {
    if (!c.killed) {
      try { c.kill(); } catch { /* 忽略 */ }
    }
  });
  setTimeout(() => process.exit(0), 300);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

run('server', ['run', 'start', '-w', '@qiji/server']);
run('client', ['run', 'dev', '-w', '@qiji/client']);
