import { io } from 'socket.io-client';
import { EVT } from '@qiji/shared/protocol';

const LISTEN_EVENTS = [
  EVT.WORLD_MOVE, EVT.WORLD_CORRECT, EVT.COMBAT_ACTION, EVT.COMBAT_DAMAGE, EVT.COMBAT_DEATH,
  EVT.LOOT_SPAWN, EVT.LOOT_DESPAWN, EVT.PLAYER_STATS, EVT.INVENTORY_UPDATE,
  EVT.SAVE_ACK, EVT.ONLINE_COUNT, EVT.CHAT_MESSAGE,
];

/**
 * Socket.IO 封装：统一事件订阅 + 测试可读的事件日志（window.__qiji.net.log）。
 * 客户端只发意图、只读服务端结果，不做数值计算。
 */
export class NetClient {
  constructor() {
    this.socket = null;
    this.cbs = new Map();
    this.log = [];
    this.damageLog = [];
    this.maxLog = 800;
    this.maxDamageLog = 2000;
  }

  connect(token) {
    if (this.socket) this.socket.disconnect();
    this.socket = io('/', { auth: { token }, transports: ['websocket', 'polling'] });
    this.socket.on('connect', () => this.dispatch('__connect', { id: this.socket.id }));
    this.socket.on('disconnect', (reason) => this.dispatch('__disconnect', { reason }));
    this.socket.on('connect_error', (err) => this.dispatch('__error', { message: err.message }));
    LISTEN_EVENTS.forEach(evt => {
      this.socket.on(evt, (payload) => {
        this.log.push({ evt, payload, at: Date.now() });
        if (this.log.length > this.maxLog) this.log.splice(0, this.log.length - this.maxLog);
        // 伤害事件单独留档：位置广播 10Hz 会快速冲刷通用日志
        if (evt === EVT.COMBAT_DAMAGE) {
          this.damageLog.push({ ...payload, at: Date.now() });
          if (this.damageLog.length > this.maxDamageLog) {
            this.damageLog.splice(0, this.damageLog.length - this.maxDamageLog);
          }
        }
        this.dispatch(evt, payload);
      });
    });
    return this.socket;
  }

  on(evt, cb) {
    if (!this.cbs.has(evt)) this.cbs.set(evt, new Set());
    this.cbs.get(evt).add(cb);
    return () => this.cbs.get(evt)?.delete(cb);
  }

  dispatch(evt, payload) {
    const set = this.cbs.get(evt);
    if (!set) return;
    set.forEach(cb => {
      try { cb(payload); } catch (err) { console.error(`[net] 处理 ${evt} 失败`, err); }
    });
  }

  emit(evt, payload) {
    this.socket?.emit(evt, payload);
  }

  /** 带 ack 的请求；5s 超时返回 { error: 'timeout' } */
  request(evt, payload, timeout = 5000) {
    return new Promise((resolve) => {
      if (!this.socket) return resolve({ error: 'not_connected' });
      let done = false;
      const timer = setTimeout(() => {
        if (done) return;
        done = true;
        resolve({ error: 'timeout' });
      }, timeout);
      this.socket.emit(evt, payload, (ack) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(ack || {});
      });
    });
  }

  /** 测试辅助：按事件名取日志（combat:damage 使用独立不裁剪留档） */
  eventsOf(evt) {
    if (evt === EVT.COMBAT_DAMAGE) return this.damageLog;
    return this.log.filter(e => e.evt === evt).map(e => e.payload);
  }

  get connected() {
    return !!this.socket?.connected;
  }
}
