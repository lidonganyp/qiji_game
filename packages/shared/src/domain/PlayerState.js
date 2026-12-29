/**
 * 服务端权威玩家状态（切片子集）。
 * 与旧 GameState 的区别：不直接读写 localStorage、不依赖 EventBus/Pixi，
 * storage / emit 由宿主注入（服务端传内存实现，浏览器可传 localStorage 适配器）。
 */
import { CLASS_BASE } from '../config/data.js';
import { computeStats, computePower } from '../config/balance.mjs';
import { applyExp, expForLevel } from './progression.js';
import { addToInventory, equipItem, unequipItem, equipmentsOf, normalizeEquipment, MAX_INVENTORY } from './inventory.js';

export const DEFAULT_CLASS = 'sword';

const emptyAttrs = () => ({ str: 0, int: 0, agi: 0, vit: 0, spi: 0 });

/** 新角色初始存档（与旧版字段保持兼容，缺字段由 loadFrom 补默认值） */
export function createInitialState({ classId = DEFAULT_CLASS, displayName = '无名侠客' } = {}) {
  const cfg = CLASS_BASE[classId] || CLASS_BASE[DEFAULT_CLASS];
  return {
    version: 1,
    displayName,
    classId,
    element: 'fire',
    level: 1,
    exp: 0,
    expNext: expForLevel(1),
    hp: cfg.hp,
    qi: cfg.qi,
    baseMaxHp: cfg.hp,
    baseMaxQi: cfg.qi,
    attrs: { ...cfg.attrs },
    gold: 0,
    jade: 0,
    forgeLayer: 1,
    totalKills: 0,
    rebirth: 0,
    pityPurple: 0,
    pityOrange: 0,
    inventory: [],
    equipment: [],
    mapId: null,
    posX: null,
    posY: null,
    lastSavedAt: 0,
  };
}

export class PlayerState {
  /**
   * @param {{data?: object, storage?: {get():object|null, set(object):void}, emit?: Function}} [opts]
   */
  constructor({ data = null, storage = null, emit = null } = {}) {
    this.storage = storage;
    this.emit = typeof emit === 'function' ? emit : () => {};
    const raw = data || (storage ? storage.get() : null);
    this.data = this.normalize(raw);
    this.recompute();
  }

  normalize(raw) {
    const base = createInitialState({ classId: raw?.classId || DEFAULT_CLASS, displayName: raw?.displayName || '无名侠客' });
    const merged = { ...base };
    Object.keys(raw || {}).forEach(k => {
      if (raw[k] !== undefined && raw[k] !== null) merged[k] = raw[k];
    });
    const cfg = CLASS_BASE[merged.classId] || CLASS_BASE[DEFAULT_CLASS];
    merged.classId = CLASS_BASE[merged.classId] ? merged.classId : DEFAULT_CLASS;
    merged.attrs = { ...emptyAttrs(), ...(merged.attrs && typeof merged.attrs === 'object' ? merged.attrs : cfg.attrs) };
    if (typeof merged.baseMaxHp !== 'number') merged.baseMaxHp = cfg.hp + (merged.level - 1) * cfg.growth.hp;
    if (typeof merged.baseMaxQi !== 'number') merged.baseMaxQi = cfg.qi + (merged.level - 1) * cfg.growth.qi;
    merged.expNext = expForLevel(merged.level);
    merged.inventory = Array.isArray(merged.inventory)
      ? merged.inventory.filter(it => it && typeof it === 'object').map(it => ({ ...it, equipped: !!it.equipped }))
      : [];
    merged.equipment = normalizeEquipment(merged.inventory);
    merged.pityPurple = merged.pityPurple || 0;
    merged.pityOrange = merged.pityOrange || 0;
    return merged;
  }

  recompute() {
    const stats = this.getStats();
    this.data.maxHp = stats.maxHp;
    this.data.maxQi = stats.maxQi;
    this.data.power = computePower(stats);
    if (!Number.isFinite(this.data.hp)) this.data.hp = stats.maxHp;
    this.data.hp = Math.min(this.data.hp, stats.maxHp);
    if (!Number.isFinite(this.data.qi)) this.data.qi = stats.maxQi;
    this.data.qi = Math.min(this.data.qi, stats.maxQi);
    return stats;
  }

  getStats() {
    return computeStats(this.data);
  }

  get(key) {
    return this.data[key];
  }

  /**
   * 落库结构：与旧存档兼容（equipment + inventory 同时写，equipment 只含已穿戴）。
   */
  toSaveData() {
    this.data.equipment = equipmentsOf(this.data.inventory);
    return { ...this.data };
  }

  /** 客户端快照（不含内部字段） */
  snapshot() {
    const stats = this.getStats();
    return {
      classId: this.data.classId,
      displayName: this.data.displayName,
      level: this.data.level,
      exp: this.data.exp,
      expNext: this.data.expNext,
      gold: this.data.gold,
      hp: Math.round(this.data.hp),
      maxHp: stats.maxHp,
      qi: Math.round(this.data.qi),
      maxQi: stats.maxQi,
      power: computePower(stats),
      attrs: { ...this.data.attrs },
      stats,
      inventory: this.data.inventory.map(it => ({ ...it })),
      equipment: equipmentsOf(this.data.inventory).map(it => ({ ...it })),
      totalKills: this.data.totalKills,
      element: this.data.element,
    };
  }

  statsPayload() {
    const s = this.snapshot();
    return {
      level: s.level, exp: s.exp, expNext: s.expNext,
      hp: s.hp, maxHp: s.maxHp, qi: s.qi, maxQi: s.maxQi,
      gold: s.gold, stats: s.stats, power: s.power,
    };
  }

  addExp(amount) {
    const levels = applyExp(this.data, amount);
    this.recompute();
    this.emit('stats');
    return levels;
  }

  addGold(amount) {
    const gain = Math.max(0, Math.floor(Number(amount) || 0));
    this.data.gold += gain;
    this.emit('stats');
    return gain;
  }

  addItem(item) {
    const r = addToInventory(this.data.inventory, item, MAX_INVENTORY);
    if (r.added) {
      this.data.equipment = equipmentsOf(this.data.inventory);
      this.emit('inventory');
    }
    return r;
  }

  equip(itemId) {
    const r = equipItem(this.data.inventory, itemId);
    if (r.ok) {
      this.recompute();
      this.data.equipment = equipmentsOf(this.data.inventory);
      this.emit('stats');
    }
    return r;
  }

  unequip(itemId) {
    const r = unequipItem(this.data.inventory, itemId);
    if (r.ok) {
      this.recompute();
      this.data.equipment = equipmentsOf(this.data.inventory);
      this.emit('stats');
    }
    return r;
  }

  heal(amount) {
    const stats = this.getStats();
    this.data.hp = Math.min(stats.maxHp, this.data.hp + Math.max(0, Number(amount) || 0));
    return Math.round(this.data.hp);
  }

  damage(amount) {
    this.data.hp = Math.max(0, this.data.hp - Math.max(0, Number(amount) || 0));
    return Math.round(this.data.hp);
  }

  get isDead() {
    return this.data.hp <= 0;
  }
}
