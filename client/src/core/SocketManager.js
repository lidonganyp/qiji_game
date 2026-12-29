/**
 * Socket.IO 客户端管理器
 * 处理实时通信：在线玩家、组队、交易、通知
 */
import { io } from 'socket.io-client';

export class SocketManager {
  constructor(events) {
    this._events = events;
    this._socket = null;
    this._connected = false;
  }

  /** 连接到服务器 */
  connect(token) {
    if (this._socket) this.disconnect();

    this._socket = io(window.location.origin, {
      auth: { token },
      reconnection: true,
      reconnectionDelay: 1000,
    });

    this._socket.on('connect', () => {
      this._connected = true;
      this._events.emit('socket:connected');
    });

    this._socket.on('disconnect', () => {
      this._connected = false;
      this._events.emit('socket:disconnected');
    });

    // 在线人数
    this._socket.on('online:count', (count) => {
      this._events.emit('online:count', count);
    });

    // 通知
    this._socket.on('notification', (data) => {
      this._events.emit('notification', data);
    });

    // 聊天消息（服务端 POST /api/chat 后广播）
    this._socket.on('chat:message', (msg) => {
      this._events.emit('chat:message', msg);
    });

    return this;
  }

  /** 断开连接 */
  disconnect() {
    if (this._socket) {
      this._socket.disconnect();
      this._socket = null;
      this._connected = false;
    }
  }

  /** 是否已连接 */
  isConnected() {
    return this._connected;
  }

  /** 发送心跳 */
  heartbeat(map) {
    this._socket?.emit('heartbeat', { map });
  }

  /** 获取在线玩家 */
  getOnlinePlayers() {
    return new Promise((resolve) => {
      if (!this._socket) return resolve([]);
      this._socket.emit('players:online', (players) => {
        resolve(players || []);
      });
    });
  }

  /** 创建队伍 */
  createTeam(name) {
    return new Promise((resolve) => {
      if (!this._socket) return resolve({ error: '未连接' });
      this._socket.emit('team:create', { name }, resolve);
    });
  }

  /** 加入队伍 */
  joinTeam(teamId) {
    return new Promise((resolve) => {
      if (!this._socket) return resolve({ error: '未连接' });
      this._socket.emit('team:join', { teamId }, resolve);
    });
  }

  /** 离开队伍 */
  leaveTeam() {
    return new Promise((resolve) => {
      if (!this._socket) return resolve({ error: '未连接' });
      this._socket.emit('team:leave', resolve);
    });
  }

  /** 获取队伍信息 */
  getTeamInfo() {
    return new Promise((resolve) => {
      if (!this._socket) return resolve({ team: null });
      this._socket.emit('team:info', resolve);
    });
  }

  /** 发起交易 */
  proposeTrade(receiverId, items, gold) {
    return new Promise((resolve) => {
      if (!this._socket) return resolve({ error: '未连接' });
      this._socket.emit('trade:propose', { receiverId, items, gold }, resolve);
    });
  }

  /** 接受交易 */
  acceptTrade(tradeId) {
    return new Promise((resolve) => {
      if (!this._socket) return resolve({ error: '未连接' });
      this._socket.emit('trade:accept', { tradeId }, resolve);
    });
  }

  /** 拒绝交易 */
  rejectTrade(tradeId) {
    return new Promise((resolve) => {
      if (!this._socket) return resolve({ error: '未连接' });
      this._socket.emit('trade:reject', { tradeId }, resolve);
    });
  }

  /** 获取交易列表 */
  getTradeList() {
    return new Promise((resolve) => {
      if (!this._socket) return resolve([]);
      this._socket.emit('trade:list', resolve);
    });
  }

  /** 获取通知 */
  getNotifications() {
    return new Promise((resolve) => {
      if (!this._socket) return resolve([]);
      this._socket.emit('notifications:list', resolve);
    });
  }

  /** 标记通知已读 */
  markNotificationsRead(lastId) {
    this._socket?.emit('notifications:read', { lastId });
  }
}
