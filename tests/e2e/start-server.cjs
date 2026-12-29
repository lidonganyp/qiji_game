/**
 * 切片 e2e 专用服务端启动器：先清理测试库，再以 ESM 动态 import 启动真实服务端。
 * （Playwright 在 globalSetup 之前就会拉起 webServer，因此清理必须在这里做）
 */
const fs = require('fs');
const path = require('path');

const dbPath = process.env.DB_PATH || path.join(__dirname, '..', '..', 'test-results', 'slice-e2e.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
for (const f of [dbPath, `${dbPath}-wal`, `${dbPath}-shm`]) {
  try { fs.unlinkSync(f); } catch { /* 不存在或未加锁 */ }
}

import('../../apps/server/src/index.js').catch((err) => {
  console.error('[e2e] 服务端启动失败', err);
  process.exit(1);
});
