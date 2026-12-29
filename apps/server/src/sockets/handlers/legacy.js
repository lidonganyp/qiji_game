import { EVT } from '@qiji/shared/protocol';
import * as presenceRepo from '../../db/repos/presenceRepo.js';
import * as socialRepo from '../../db/repos/socialRepo.js';

/**
 * 旧客户端仍在使用的社交事件（组队 / 交易 / 通知 / 心跳 / 在线列表）。
 * 切片不做这些功能的 UI，但保留协议避免旧版回归。
 */
export function registerLegacyHandlers(socket, io) {
  const userId = () => socket.data.userId;

  socket.on(EVT.HEARTBEAT, (data) => {
    if (!userId()) return;
    presenceRepo.heartbeat(userId(), data?.map || 'main');
  });

  socket.on('players:online', (callback) => {
    if (typeof callback !== 'function') return;
    callback(presenceRepo.onlinePlayers(50));
  });

  socket.on('team:create', (data, callback) => {
    try {
      const teamId = socialRepo.createTeam(userId(), data?.name || '队伍');
      callback?.({ success: true, teamId });
    } catch {
      callback?.({ error: '创建队伍失败' });
    }
  });

  socket.on('team:join', (data, callback) => {
    try {
      const result = socialRepo.joinTeam(data?.teamId, userId());
      callback?.(result.ok ? { success: true } : { error: '加入失败' });
    } catch {
      callback?.({ error: '加入失败' });
    }
  });

  socket.on('team:leave', (callback) => {
    socialRepo.leaveTeam(userId());
    callback?.({ success: true });
  });

  socket.on('team:info', (callback) => {
    callback?.(socialRepo.teamInfo(userId()));
  });

  socket.on('trade:propose', (data, callback) => {
    try {
      const tradeId = socialRepo.proposeTrade({
        senderId: userId(),
        receiverId: data.receiverId,
        items: data.items,
        gold: data.gold,
      });
      io.emit(`user:${data.receiverId}:notification`, { type: 'trade_request', tradeId });
      callback?.({ success: true, tradeId });
    } catch {
      callback?.({ error: '发起交易失败' });
    }
  });

  socket.on('trade:accept', (data, callback) => {
    try {
      callback?.(socialRepo.acceptTrade(data?.tradeId, userId())?.ok ? { success: true } : { error: '交易不存在' });
    } catch {
      callback?.({ error: '接受交易失败' });
    }
  });

  socket.on('trade:reject', (data, callback) => {
    socialRepo.rejectTrade(data?.tradeId, userId());
    callback?.({ success: true });
  });

  socket.on('trade:list', (callback) => {
    callback?.(socialRepo.pendingTrades(userId()));
  });

  socket.on('notifications:list', (callback) => {
    callback?.(socialRepo.unreadNotifications(userId()));
  });

  socket.on('notifications:read', (data) => {
    socialRepo.markNotificationsRead(userId(), data?.lastId || 999999);
  });
}
