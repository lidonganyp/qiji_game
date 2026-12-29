import { EVT, CORRECT_REASON, PROTOCOL_VERSION } from '@qiji/shared/protocol';
import { REALTIME } from '@qiji/shared/config/constants.js';
import { CLASS_BASE } from '@qiji/shared/config/data.js';
import { PlayerState, createInitialState } from '@qiji/shared/domain/PlayerState.js';
import { guestLogin } from '../../services/authService.js';
import { persistPlayerState } from '../../services/saveService.js';
import * as savesRepo from '../../db/repos/savesRepo.js';
import * as usersRepo from '../../db/repos/usersRepo.js';
import * as presenceRepo from '../../db/repos/presenceRepo.js';
import { PlayerEntity } from '../../game/player.js';

/** 落库 + 回执（save:ack 供客户端显示"已存档"） */
export function persistPlayer(world, player, { ack = true } = {}) {
  const result = persistPlayerState(player.userId, player.state, {
    mapId: world.room.mapId,
    x: Math.round(player.x),
    y: Math.round(player.y),
    version: 2,
  });
  player.dirty = false;
  if (ack && player.socketId) world.io.to(player.socketId).emit(EVT.SAVE_ACK, result);
  return result;
}

/** 找到玩家所在房间的实体（切片只有 1 个房间） */
export function playerOf(socket, world) {
  const userId = socket.data.userId;
  if (!userId) return null;
  return world.room.getPlayer(userId);
}

export function registerWorldHandlers(socket, world, io) {
  const ackOf = (fn) => (typeof fn === 'function' ? fn : () => {});

  socket.on(EVT.AUTH_GUEST, (payload, ack) => {
    const cb = ackOf(ack);
    try {
      const result = guestLogin({ name: payload?.name, userId: socket.data.userId });
      socket.data.userId = result.userId;
      socket.data.token = result.token;
      presenceRepo.setOnline(result.userId, true, world.room.mapId);
      cb(result);
    } catch (err) {
      console.error('[socket] auth:guest 失败：', err);
      cb({ error: '游客登录失败' });
    }
  });

  socket.on(EVT.PLAYER_CREATE, (payload, ack) => {
    const cb = ackOf(ack);
    const userId = socket.data.userId;
    if (!userId) return cb({ error: '未登录' });
    const classId = payload?.classId;
    if (!CLASS_BASE[classId]) return cb({ error: '职业非法' });
    try {
      const existing = savesRepo.loadSaveData(userId);
      let state;
      if (existing) {
        state = new PlayerState({ data: existing });
      } else {
        const displayName = (payload?.displayName || '').trim().slice(0, 16) || `侠客${userId}`;
        state = new PlayerState({ data: createInitialState({ classId, displayName }) });
        usersRepo.updateDisplayName(userId, displayName);
        persistPlayerState(userId, state, { mapId: world.room.mapId, version: 2 });
      }
      cb({ snapshot: state.snapshot(), created: !existing });
    } catch (err) {
      console.error('[socket] player:create 失败：', err);
      cb({ error: '创建角色失败' });
    }
  });

  socket.on(EVT.ROOM_JOIN, (payload, ack) => {
    const cb = ackOf(ack);
    const userId = socket.data.userId;
    if (!userId) return cb({ error: '未登录' });
    try {
      const { room } = world;
      const saved = savesRepo.loadSaveData(userId);
      const state = new PlayerState({ data: saved });
      const now = Date.now();
      let player = room.getPlayer(userId);

      if (player) {
        // 90s grace 内重连：实体交还，位置保持
        player.state = state;
        player.socketId = socket.id;
        player.online = true;
        player.disconnectAt = 0;
        player.lastInputAt = now;
      } else {
        const spawn = room.map.playerSpawn;
        const x = room.map.isWalkable(spawn.x, spawn.y) ? spawn.x : room.map.pixelWidth / 2;
        const y = room.map.isWalkable(spawn.x, spawn.y) ? spawn.y : room.map.pixelHeight / 2;
        // 新会话（含离线超过 grace）：回出生点并满血（验收 §8.2-6）
        state.data.hp = state.getStats().maxHp;
        state.data.qi = state.getStats().maxQi;
        player = new PlayerEntity({
          userId,
          socketId: socket.id,
          state,
          x,
          y,
          name: state.get('displayName'),
          classId: state.get('classId'),
        });
        player.lastInputAt = now;
        player.dirty = true;
        room.addPlayer(player);
      }

      socket.join(room.id);
      socket.data.roomId = room.id;
      socket.data.joined = true;
      presenceRepo.setOnline(userId, true, room.mapId);
      io.to(room.id).emit(EVT.ONLINE_COUNT, { n: room.onlineCount() });

      const stateSnapshot = state.snapshot();
      cb({
        protocol: PROTOCOL_VERSION,
        ...room.snapshot(),
        self: {
          ...player.snapshot(),
          ...stateSnapshot,
          name: player.name,
          x: Math.round(player.x),
          y: Math.round(player.y),
        },
      });
      room.broadcastMove(Date.now());
    } catch (err) {
      console.error('[socket] room:join 失败：', err);
      cb({ error: '进入地图失败' });
    }
  });

  socket.on(EVT.ROOM_LEAVE, (payload, ack) => {
    const cb = ackOf(ack);
    const player = playerOf(socket, world);
    if (player) {
      persistPlayer(world, player);
      world.room.removePlayer(player.userId);
      io.to(world.room.id).emit(EVT.ONLINE_COUNT, { n: world.room.onlineCount() });
    }
    socket.leave(world.room.id);
    socket.data.roomId = null;
    socket.data.joined = false;
    presenceRepo.setOnline(socket.data.userId, false, world.room.mapId);
    cb({ ok: true });
  });

  /**
   * 客户端模拟 + 服务端校验：
   * 位移 ≤ 128px/s × dt(≤250ms) × 1.2 + 16px 容差，且落点必须可行走，否则回 world:correct。
   */
  socket.on(EVT.MOVE_INPUT, (payload) => {
    const player = playerOf(socket, world);
    if (!player || player.state.isDead) return;
    // 重连握手（room:join）完成前丢弃移动输入：避免断线期间客户端缓存的
    // move:input 在重连瞬间被服务端接受，造成位置漂移（issue #2）。
    if (!socket.data.joined || !player.online || player.socketId !== socket.id) return;
    const x = Number(payload?.x);
    const y = Number(payload?.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const now = Date.now();
    const dt = Math.min(250, Math.max(0, now - (player.lastInputAt || now)));
    const moved = Math.hypot(x - player.x, y - player.y);
    const maxDist = REALTIME.PLAYER_SPEED * (dt / 1000) * 1.2 + 16;
    if (moved > maxDist) {
      socket.emit(EVT.WORLD_CORRECT, { x: Math.round(player.x), y: Math.round(player.y), reason: CORRECT_REASON.SPEED });
      return;
    }
    if (!world.room.map.isWalkable(x, y)) {
      socket.emit(EVT.WORLD_CORRECT, { x: Math.round(player.x), y: Math.round(player.y), reason: CORRECT_REASON.BLOCKED });
      return;
    }
    player.x = x;
    player.y = y;
    player.dir = ['down', 'left', 'right', 'up'].includes(payload?.dir) ? payload.dir : player.dir;
    player.moving = !!payload?.moving;
    player.lastInputAt = now;
    player.lastMoveAt = now;
    player.dirty = true;
  });
}

/** 断线：保留实体 90s（grace），立即落库避免丢进度 */
export function handleDisconnect(socket, world, io) {
  const player = playerOf(socket, world);
  if (!player) return;
  player.online = false;
  player.socketId = null;
  player.disconnectAt = Date.now();
  player.moving = false;
  try {
    persistPlayer(world, player, { ack: false });
  } catch (err) {
    console.warn('[socket] 断线落库失败：', err.message);
  }
  presenceRepo.setOnline(player.userId, false, world.room.mapId);
  io.to(world.room.id).emit(EVT.ONLINE_COUNT, { n: world.room.onlineCount() });
}
