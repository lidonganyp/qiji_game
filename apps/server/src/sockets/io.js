import { Server } from 'socket.io';
import { REALTIME } from '@qiji/shared/config/constants.js';
import { verifyToken } from '../services/authService.js';
import { registerWorldHandlers, handleDisconnect } from './handlers/world.js';
import { registerCombatHandlers } from './handlers/combat.js';
import { registerLootHandlers } from './handlers/loot.js';
import { registerEquipHandlers } from './handlers/equip.js';
import { registerLegacyHandlers } from './handlers/legacy.js';

/**
 * Socket.IO 装配：握手鉴权（可缺省 token 以便游客登录）→ 逐 socket 注册 handler。
 * 单 socket 30 msg/s 限流，超出丢弃（architecture-v2.md §5.3）。
 */
export function createIo(server, { getWorld }) {
  const io = new Server(server, { cors: { origin: '*' } });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next();
    try {
      socket.data.userId = verifyToken(token).userId;
      next();
    } catch {
      next(new Error('登录已过期'));
    }
  });

  io.on('connection', (socket) => {
    const world = getWorld();
    if (!world) {
      socket.disconnect(true);
      return;
    }
    let windowStart = Date.now();
    let count = 0;
    socket.use((packet, next) => {
      const now = Date.now();
      if (now - windowStart > 1000) {
        windowStart = now;
        count = 0;
      }
      count += 1;
      if (count > REALTIME.MESSAGE_RATE_LIMIT) return; // 超限丢弃，不进入 handler
      next();
    });
    socket.on('error', (err) => console.warn('[socket] 中间件错误：', err.message));

    registerWorldHandlers(socket, world, io);
    registerCombatHandlers(socket, world);
    registerLootHandlers(socket, world);
    registerEquipHandlers(socket, world);
    registerLegacyHandlers(socket, io);

    socket.on('disconnect', () => {
      try {
        handleDisconnect(socket, world, io);
      } catch (err) {
        console.warn('[socket] 断线处理失败：', err.message);
      }
    });
  });

  return io;
}
