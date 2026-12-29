import { TICK_MS, MOVE_BROADCAST_MS, MAP_ID, MAP_PATH } from '../config.js';
import { loadMap } from './map.js';
import { Room } from './room.js';

/** 世界：持有地图与房间，驱动 20Hz 模拟 / 10Hz 位置广播 */
export class World {
  constructor({ io }) {
    this.io = io;
    this.map = loadMap(MAP_PATH);
    this.room = new Room({ io, id: MAP_ID, mapId: MAP_ID, map: this.map });
    this.timer = setInterval(() => this.tick(), TICK_MS);
    this.timer.unref?.();
    this.lastTickAt = Date.now();
  }

  tick() {
    const now = Date.now();
    const dt = Math.min(500, now - this.lastTickAt) || TICK_MS;
    this.lastTickAt = now;
    try {
      this.room.update(now, dt);
      if (now - this.room.lastBroadcastAt >= MOVE_BROADCAST_MS) this.room.broadcastMove(now);
    } catch (err) {
      console.error('[world] tick 异常：', err);
    }
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}
