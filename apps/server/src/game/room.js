import { REALTIME } from '@qiji/shared/config/constants.js';
import { RECONNECT_GRACE_MS } from '../config.js';
import { EVT } from '@qiji/shared/protocol';
import { createMonster } from './monster.js';
import { monsterAttack, respawnPlayer } from './combat.js';
import { lootWire } from './loot.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** 单房间：实体表 + tick 模拟 + 批量广播（切片固定 1 图 1 房间） */
export class Room {
  constructor({ io, id, mapId, map }) {
    this.io = io;
    this.id = id;
    this.mapId = mapId;
    this.map = map;
    this.players = new Map();
    this.monsters = new Map();
    this.loot = new Map();
    this.tickCount = 0;
    this.lastBroadcastAt = 0;
    (map.monsterSpawns || [])
      .slice(0, REALTIME.MONSTER_MAX_ALIVE)
      .forEach((spawn, i) => {
        const monster = createMonster(i + 1, spawn);
        this.monsters.set(monster.id, monster);
      });
  }

  emit(event, payload) {
    this.io.to(this.id).emit(event, payload);
  }

  emitToUser(userId, event, payload) {
    for (const p of this.players.values()) {
      if (p.userId === userId && p.socketId) this.io.to(p.socketId).emit(event, payload);
    }
  }

  addPlayer(player) {
    this.players.set(player.userId, player);
  }

  getPlayer(userId) {
    return this.players.get(userId) || null;
  }

  removePlayer(userId) {
    this.players.delete(userId);
  }

  snapshot() {
    return {
      roomId: this.id,
      mapId: this.mapId,
      tick: this.tickCount,
      players: [...this.players.values()].map(p => p.toWire()),
      monsters: [...this.monsters.values()].map(m => m.toWire()),
      groundItems: [...this.loot.values()].map(lootWire),
      map: { width: this.map.width, height: this.map.height, tileW: this.map.tileW, tileH: this.map.tileH },
    };
  }

  pushStats(player) {
    this.emitToUser(player.userId, EVT.PLAYER_STATS, player.state.statsPayload());
  }

  /** 在线人数只统计 online=true（grace 期断线玩家不计入） */
  onlineCount() {
    let n = 0;
    this.players.forEach(p => {
      if (p.online) n += 1;
    });
    return n;
  }

  broadcastMove(now) {
    this.lastBroadcastAt = now;
    const entities = [];
    this.players.forEach(p => entities.push(p.toWire()));
    this.monsters.forEach(m => {
      if (m.alive) entities.push(m.toWire());
    });
    this.emit(EVT.WORLD_MOVE, { t: now, entities });
  }

  /** dtMs：tick 间隔（50ms） */
  update(now, dtMs) {
    this.tickCount += 1;

    // 玩家：复活 / 自然回血 / 断线 grace 回收
    this.players.forEach(p => {
      if (p.respawnAt && now >= p.respawnAt) respawnPlayer(this, p, now);
      if (!p.state.isDead) {
        const stats = p.state.getStats();
        const before = p.state.data.hp;
        p.state.data.hp = Math.min(stats.maxHp, p.state.data.hp + stats.maxHp * REALTIME.HP_REGEN_PER_SEC * (dtMs / 1000));
        p.state.data.qi = Math.min(stats.maxQi, p.state.data.qi + stats.maxQi * REALTIME.QI_REGEN_PER_SEC * (dtMs / 1000));
        if (Math.abs(p.state.data.hp - before) > 1) p.dirty = true;
      }
      if (!p.online && p.disconnectAt && now - p.disconnectAt > RECONNECT_GRACE_MS) {
        this.players.delete(p.userId);
      }
    });

    // 怪物：追击 / 攻击 / 回巢 / 重生
    this.monsters.forEach(m => {
      if (!m.alive) {
        if (m.respawnAt && now >= m.respawnAt) {
          m.reset();
          this.emit(EVT.WORLD_MOVE, { t: now, entities: [m.toWire()] });
        }
        return;
      }
      const target = this.nearestPlayer(m, REALTIME.MONSTER_AGGRO_RANGE);
      const homeDist = dist(m, m.spawn);
      if (target && homeDist <= REALTIME.MONSTER_LEASH_RANGE) {
        const d = dist(m, target);
        if (d > 40) {
          this.stepMonster(m, target.x, target.y, dtMs);
        } else {
          m.moving = false;
          monsterAttack(this, m, target, now);
        }
      } else if (homeDist > 4) {
        this.stepMonster(m, m.spawn.x, m.spawn.y, dtMs);
      } else {
        m.moving = false;
      }
    });

    // 地面物品过期
    this.loot.forEach((g, id) => {
      if (now > g.expireAt) {
        this.loot.delete(id);
        this.emit(EVT.LOOT_DESPAWN, { id, byPlayerId: null });
      }
    });
  }

  nearestPlayer(monster, range) {
    let best = null;
    let bestDist = range;
    this.players.forEach(p => {
      if (!p.online || p.state.isDead) return;
      const d = dist(monster, p);
      if (d <= bestDist) {
        best = p;
        bestDist = d;
      }
    });
    return best;
  }

  stepMonster(monster, tx, ty, dtMs) {
    const dx = tx - monster.x;
    const dy = ty - monster.y;
    const len = Math.hypot(dx, dy) || 1;
    const step = Math.min(len, monster.speed * (dtMs / 1000));
    const nx = monster.x + (dx / len) * step;
    const ny = monster.y + (dy / len) * step;
    monster.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    if (this.map.isWalkable(nx, ny)) {
      monster.x = nx;
      monster.y = ny;
      monster.moving = true;
    } else {
      monster.moving = false;
    }
  }
}
