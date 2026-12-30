import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// 旧试玩服的账号与存档继续隔离，两服都只能在游戏内购买加速。
const trial = process.argv.slice(2).some(x => x === '--trial' || x === '--fast');
const port = Number(process.env.PORT || (trial ? 3101 : 3001));
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT 应为 1 至 65535 的整数');
process.env.PORT = String(port);

function localData() {
  if (process.platform === 'win32') return process.env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local');
  if (process.platform === 'darwin') return join(homedir(), 'Library', 'Application Support');
  return process.env.XDG_DATA_HOME || join(homedir(), '.local', 'share');
}

// 按项目真实路径隔离不同副本，不把本地凭据打包到源码或静态资源中。
const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)));
const project = createHash('sha256').update(process.platform === 'win32' ? root.toLowerCase() : root)
  .digest('hex').slice(0, 16);
const directory = resolve(localData(), 'qiji', trial ? 'idle-fast' : 'idle', project);
if (trial) {
  // 试玩服始终使用专用数据目录，忽略终端继承的常规服存档和登录密钥。
  process.env.DB_PATH = join(directory, 'fast.db');
  delete process.env.JWT_SECRET;
}
if (!process.env.JWT_SECRET || !process.env.DB_PATH) mkdirSync(directory, { recursive: true, mode: 0o700 });

if (!process.env.JWT_SECRET) {
  const file = join(directory, trial ? 'fast-session.key' : 'session.key');
  try {
    writeFileSync(file, randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 });
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
  }
  const key = readFileSync(file, 'utf8').trim();
  if (!/^[a-f0-9]{64}$/.test(key)) throw new Error('本地登录密钥损坏，请从备份恢复 ' + file);
  process.env.JWT_SECRET = key;
}

if (!process.env.DB_PATH) process.env.DB_PATH = join(directory, 'idle.db');
else if (process.env.DB_PATH !== ':memory:') process.env.DB_PATH = resolve(process.env.DB_PATH);
const label = trial ? '[横屏挂机版 · 独立试玩服]' : '[横屏挂机版]';
console.log(label + ' 存档路径 ' + process.env.DB_PATH);
console.log(label + ' 访问 http://localhost:' + port + '/idle.html');

// config.js 在加载时读取环境变量，因此要最后再导入原服务端入口。
await import('../apps/server/src/index.js');
