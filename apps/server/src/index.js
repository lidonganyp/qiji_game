import http from 'node:http';
import { PORT, DB_PATH, SAVE_INTERVAL_MS, MAP_ID } from './config.js';
import { migrateAccounts } from './services/idleService.js';
import { initDb, closeDb } from './db/index.js';
import { createApp } from './http/app.js';
import { createIo } from './sockets/io.js';
import { World } from './game/world.js';
import { persistPlayer } from './sockets/handlers/world.js';

initDb(DB_PATH);
migrateAccounts();

/** @type {World | null} */
let world = null;
const server = http.createServer();
const io = createIo(server, { getWorld: () => world });
world = new World({ io });
const app = createApp({ io });
server.on('request', app);

// 服务端主导自动存档：脏实体每 15s flush 一次（客户端不再 POST /api/save）
const saveTimer = setInterval(() => {
  if (!world) return;
  world.room.players.forEach(player => {
    if (!player.dirty) return;
    try {
      persistPlayer(world, player);
    } catch (err) {
      console.warn(`[save] 玩家 ${player.userId} 落库失败：`, err.message);
    }
  });
}, SAVE_INTERVAL_MS);
saveTimer.unref?.();

server.listen(PORT, () => {
  console.log(`Game server running at http://localhost:${PORT}`);
  console.log(`Socket.IO enabled (map=${MAP_ID}, db=${DB_PATH})`);
});

let closing = false;
function shutdown(signal) {
  if (closing) return;
  closing = true;
  console.log(`[server] 收到 ${signal}，开始优雅关闭...`);
  clearInterval(saveTimer);
  try {
    world?.room.players.forEach(player => {
      if (!player.dirty) return;
      persistPlayer(world, player, { ack: false });
    });
  } catch (err) {
    console.warn('[server] 关闭前落库失败：', err.message);
  }
  world?.stop();
  io.close();
  server.close(() => {
    closeDb(); // 含 wal_checkpoint(TRUNCATE)
    process.exit(0);
  });
  setTimeout(() => {
    try { closeDb(); } catch { /* 忽略 */ }
    process.exit(0);
  }, 3000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('uncaughtException', (err) => console.error('[server] 未捕获异常：', err));
process.on('unhandledRejection', (err) => console.error('[server] 未处理的 Promise 拒绝：', err));
