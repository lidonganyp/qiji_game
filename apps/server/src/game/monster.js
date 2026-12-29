import { M_DATA } from '@qiji/shared/config/data.js';

/** 森林地图使用 M_DATA 前三只（野狼 / 树精 / 毒蛛），等级与数值沿用静态表 */
const FOREST_BASES = M_DATA.slice(0, 3);
const MONSTER_SPEED = 55;

export class MonsterEntity {
  constructor({ seq, spawn, base }) {
    this.id = `m${seq}`;
    this.kind = 'monster';
    this.spawnIndex = seq;
    this.spawn = spawn;
    this.base = base;
    this.name = base.name;
    this.element = base.element;
    this.level = base.level || 1;
    this.maxHp = base.baseHp;
    this.hp = base.baseHp;
    this.power = base.basePower;
    this.x = spawn.x;
    this.y = spawn.y;
    this.dir = 'down';
    this.moving = false;
    this.alive = true;
    this.respawnAt = 0;
    this.lastAttackAt = 0;
    this.firstHitUserId = null;
    this.speed = MONSTER_SPEED;
  }

  reset() {
    this.hp = this.maxHp;
    this.alive = true;
    this.x = this.spawn.x;
    this.y = this.spawn.y;
    this.dir = 'down';
    this.moving = false;
    this.lastAttackAt = 0;
    this.firstHitUserId = null;
    this.respawnAt = 0;
    return this;
  }

  toWire() {
    return {
      id: this.id, kind: this.kind, type: this.name, x: Math.round(this.x), y: Math.round(this.y),
      dir: this.dir, moving: this.moving, hp: this.hp, maxHp: this.maxHp, name: this.name,
      element: this.element, level: this.level,
    };
  }
}

export function pickMonsterBase(spawnIndex) {
  return FOREST_BASES[spawnIndex % FOREST_BASES.length];
}

export function createMonster(seq, spawn) {
  return new MonsterEntity({ seq, spawn, base: pickMonsterBase(seq) });
}
