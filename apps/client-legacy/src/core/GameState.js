/**
 * 游戏状态管理 - 不可变更新模式
 * 数值口径全部委托给 config/balance.mjs（与 server.js 共用同一实现）
 */
import {
  ELEMENTS, CLASS_BASE, SKILLS, PETS, MOUNTS, WING_TIERS, WING_NAMES, WING_UPGRADES,
  WING_BLESSING_MAX, WING_ACQUIRE, ACHIEVEMENTS, DAILY_QUESTS, CONSUMABLES, DECOMPOSE_TABLE,
  DECOMPOSE_HIGH_REFINE, LINGYUN_SHARDS_PER_STONE, REBIRTH_STAGES, REBIRTH_BASE, COMBO_HARD_CAP,
  EQUIP_SLOTS, BUILD_TAGS, CONSTRUCTION_CHOICES,
} from '../config/data.js';
import { COMBAT, GAME, OFFLINE, LOOT, INVENTORY, FORGE, CONSTRUCTION, REFINE } from '../config/constants.js';
import { computeStats, computePower, parseAffix } from '../config/balance.mjs';

/** 构筑加成的 12 个状态字段（docs/01 §3.1.3：只影响当日，refreshDaily 清零） */
export const BUILD_FIELDS = [
  'critBonus', 'atkBonus', 'critDmgBonus', 'fireBonus', 'lifeSteal', 'dmgReduce',
  'hpRegen', 'thornsDmg', 'lootBonus', 'qualityBonus', 'goldBonus', 'refineSave',
];

const MATERIAL_KEYS = [
  'refineStones', 'elementStones', 'soulStoneShards', 'soulStones', 'skyStoneShards',
  'skyStones', 'lingyunShards', 'lingyunStones', 'wingFeathers', 'tribulationPills', 'petFood',
];

const QUALITY_ORDER = ['white', 'green', 'blue', 'purple', 'orange'];

/** 初始状态 */
const INITIAL_STATE = {
  // 用户
  userId: null,
  authToken: null,
  displayName: '玄铁客',
  isGuest: false,

  // 基础属性
  level: 1,
  power: 100,
  hp: 360,
  baseMaxHp: 360,
  maxHp: 360,
  qi: 120,
  baseMaxQi: 120,
  maxQi: 120,
  attrs: { str: 25, int: 8, agi: 10, vit: 18, spi: 12 },
  atk: 0,
  matk: 0,
  def: 0,
  mdef: 0,
  gold: 1000,
  jade: 50,
  exp: 0,
  expNext: 100,

  // 熔炉
  forgeLayer: 1,
  forgeCombo: 0,
  totalKills: 0,
  maxUnlockedLayer: 1,
  stageBossCleared: 0,

  // 装备（equipment 只保存"已穿戴"装备；背包 inventory 保存全部物品）
  equipment: [],
  inventory: [],

  // 技能
  skills: {
    slash: { unlocked: true, level: 1 },
    heal: { unlocked: false, level: 0 },
    crit: { unlocked: false, level: 0 },
    fireball: { unlocked: false, level: 0 },
    shield: { unlocked: false, level: 0 },
    thunder: { unlocked: false, level: 0 },
  },

  // 构筑加成（当日生效）
  critBonus: 0,
  atkBonus: 0,
  critDmgBonus: 0,
  fireBonus: 0,
  lifeSteal: 0,
  dmgReduce: 0,
  hpRegen: 0,
  thornsDmg: 0,
  lootBonus: 0,
  qualityBonus: 0,
  goldBonus: 0,
  refineSave: 0,
  constructionChoices: [],
  buildChoiceCount: 0,
  buildTag: null,

  // 材料（docs/02 §7.9 / §6.1 / §8）
  refineStones: 5,
  elementStones: 2,
  soulStoneShards: 0,
  soulStones: 0,
  skyStoneShards: 0,
  skyStones: 0,
  lingyunShards: 0,
  lingyunStones: 0,
  wingFeathers: 0,
  tribulationPills: 0,
  petFood: 0,

  // 消耗品（不进背包）
  consumables: {},

  // 状态
  luckyNext: false,
  reviveArmed: false,
  dailyQuests: {},
  dailyCounters: {},
  dailyReset: 0,
  classId: 'sword',
  element: 'fire',
  petId: null,
  wingTier: 0,
  wingBlessing: 0,
  mountId: null,
  achievements: {},
  titles: [],
  activeTitle: null,
  dungeonRuns: {},
  bossDamage: {},
  bossKills: 0,

  // 转生
  rebirth: 0,
  rebirthAttrBonus: { str: 0, int: 0, agi: 0, vit: 0, spi: 0 },
  rebirthPointsTotal: 0,

  // 保底计数（按战斗次数累计，见 docs/02 §24.3 与常量 LOOT.PITY_*）
  pityPurple: 0,
  pityOrange: 0,

  // 离线收益（docs/02 §24.4）
  lastSaveTime: 0,
  onlineStats: null,

  // 已获取的宠物/坐骑（ID 数组）
  ownedPets: [],
  ownedMounts: [],

  // 连击计数
  comboCount: 0,
  maxCombo: 0,
};

function deepClone(obj) {
  try {
    return typeof structuredClone === 'function'
      ? structuredClone(obj)
      : JSON.parse(JSON.stringify(obj));
  } catch (e) {
    return JSON.parse(JSON.stringify(obj));
  }
}

export class GameState {
  constructor(events) {
    this._events = events;
    this._state = deepClone(INITIAL_STATE);
    this._userId = null;
    this._authToken = localStorage.getItem('xuantie_token');
    this._inBattle = false;
    this.recalcPower();
  }

  /* ==================== 基础访问 ==================== */

  get(key) {
    return this._state[key];
  }

  snapshot() {
    return { ...this._state };
  }

  set(key, value) {
    const old = this._state[key];
    this._state = { ...this._state, [key]: value };
    this._events.emit('state:change', key, value, old);
    this._events.emit(`state:${key}`, value, old);
  }

  update(partial) {
    const oldState = this._state;
    this._state = { ...this._state, ...partial };
    Object.keys(partial).forEach(key => {
      this._events.emit('state:change', key, partial[key], oldState[key]);
      this._events.emit(`state:${key}`, partial[key], oldState[key]);
    });
  }

  setUserId(id) { this._userId = id; }
  getUserId() { return this._userId; }
  setDisplayName(name) { this.set('displayName', name); }

  setAuthToken(token) {
    this._authToken = token;
    if (token) localStorage.setItem('xuantie_token', token);
    else localStorage.removeItem('xuantie_token');
  }

  getAuthToken() { return this._authToken; }

  isGuest() { return !!this._state.isGuest; }
  setGuest(flag) { this.set('isGuest', !!flag); }

  /* ==================== 存档 ==================== */

  loadFrom(data) {
    if (!data) return;
    const merged = deepClone(INITIAL_STATE);
    Object.keys(data).forEach(key => {
      if (key in merged && data[key] !== undefined && data[key] !== null) {
        merged[key] = data[key];
      }
    });

    // 旧存档迁移：构筑由"永久加成"改为"当日生效"（docs/01 §3.1.3）
    if (Array.isArray(data.completedConstructions) && data.completedConstructions.length > 0) {
      BUILD_FIELDS.forEach(f => { merged[f] = 0; });
      merged.constructionChoices = [];
    }

    // 装备规范化：equipment 只保留已穿戴物品，且必须存在于背包（修复"只增不减"）
    const inv = Array.isArray(merged.inventory) ? merged.inventory.map(e => ({ ...e })) : [];
    const equippedIds = new Set((Array.isArray(merged.equipment) ? merged.equipment : [])
      .filter(e => e && e.equipped !== false)
      .map(e => e.id));
    // 旧存档里只存在于 equipment 的已穿戴装备补回背包，避免丢失
    (Array.isArray(merged.equipment) ? merged.equipment : []).forEach(e => {
      if (e && e.equipped !== false && !inv.find(i => i.id === e.id)) {
        inv.push({ ...e, equipped: false });
      }
    });
    inv.forEach(e => { e.equipped = equippedIds.has(e.id); });
    merged.inventory = inv;
    merged.equipment = inv.filter(e => e.equipped);
    // 槽位去重：同槽位只保留最后一件
    const bySlot = new Map();
    merged.equipment.forEach(e => bySlot.set(e.slot, e));
    merged.equipment = [...bySlot.values()];
    merged.equipment.forEach(e => {
      const target = inv.find(i => i.id === e.id);
      if (target) target.equipped = true;
    });

    // 兼容旧存档：补齐五维/等级血量基准
    const cfg = CLASS_BASE[merged.classId] || CLASS_BASE.sword;
    if (!merged.attrs || typeof merged.attrs !== 'object') {
      merged.attrs = { ...cfg.attrs };
    }
    if (typeof merged.baseMaxHp !== 'number') {
      merged.baseMaxHp = cfg.hp + (merged.level - 1) * cfg.growth.hp;
    }
    if (typeof merged.baseMaxQi !== 'number') {
      merged.baseMaxQi = cfg.qi + (merged.level - 1) * cfg.growth.qi;
    }
    if (!merged.rebirthAttrBonus || typeof merged.rebirthAttrBonus !== 'object') {
      merged.rebirthAttrBonus = { str: 0, int: 0, agi: 0, vit: 0, spi: 0 };
    }
    if (typeof merged.dailyCounters !== 'object' || !merged.dailyCounters) merged.dailyCounters = {};
    if (typeof merged.consumables !== 'object' || !merged.consumables) merged.consumables = {};
    merged.forgeLayer = Math.min(Math.max(1, merged.forgeLayer || 1), FORGE.MAX_LAYER);
    merged.maxUnlockedLayer = Math.min(Math.max(merged.forgeLayer, merged.maxUnlockedLayer || 1), FORGE.MAX_LAYER);
    merged.expNext = this.calcExpNext(merged.level);
    merged.pityPurple = merged.pityPurple || 0;
    merged.pityOrange = merged.pityOrange || 0;

    this._state = merged;
    this.recalcPower();
    this._refreshSkillUnlocks();
    this._events.emit('state:loaded');
  }

  toSaveData() {
    const s = this._state;
    const data = { ...s };
    delete data.userId;
    delete data.authToken;
    delete data.isGuest;
    return data;
  }

  /* ==================== 成长 ==================== */

  /** 经验曲线（docs/game-design-balance.md §2：100 × 1.15^(level-1)） */
  calcExpNext(level) {
    return Math.round(GAME.EXP_BASE * Math.pow(GAME.EXP_GROWTH, Math.max(0, level - 1)));
  }

  /** 应用职业初始属性与成长基准（创建角色时调用） */
  applyClass(classId) {
    const cfg = CLASS_BASE[classId];
    if (!cfg) return false;
    const bonus = this._state.rebirthAttrBonus || { str: 0, int: 0, agi: 0, vit: 0, spi: 0 };
    this.update({
      classId,
      attrs: {
        str: cfg.attrs.str + (bonus.str || 0),
        int: cfg.attrs.int + (bonus.int || 0),
        agi: cfg.attrs.agi + (bonus.agi || 0),
        vit: cfg.attrs.vit + (bonus.vit || 0),
        spi: cfg.attrs.spi + (bonus.spi || 0),
      },
      baseMaxHp: cfg.hp,
      maxHp: cfg.hp,
      hp: cfg.hp,
      baseMaxQi: cfg.qi,
      maxQi: cfg.qi,
      qi: cfg.qi,
      expNext: this.calcExpNext(this._state.level),
    });
    this.recalcPower();
    this._refreshSkillUnlocks();
    return true;
  }

  /** 派生属性（与 server.js 共用实现） */
  getStats() {
    return computeStats(this._state);
  }

  recalcPower() {
    const st = this.getStats();
    const s = this._state;
    const patch = {};
    if (s.maxHp !== st.maxHp) patch.maxHp = st.maxHp;
    if (s.maxQi !== st.maxQi) patch.maxQi = st.maxQi;
    if (s.hp > st.maxHp) patch.hp = st.maxHp;
    if (s.qi > st.maxQi) patch.qi = st.maxQi;
    patch.power = computePower(st);
    patch.atk = st.atk;
    patch.matk = st.matk;
    patch.def = st.def;
    patch.mdef = st.mdef;
    this.update(patch);
  }

  checkLevelUp() {
    const s = this._state;
    const cfg = CLASS_BASE[s.classId] || CLASS_BASE.sword;
    const g = cfg.growth;
    let leveled = false;

    let level = s.level;
    let exp = s.exp;
    let expNext = s.expNext;
    let baseHp = s.baseMaxHp || cfg.hp;
    let baseQi = s.baseMaxQi || cfg.qi;
    const attrs = { ...(s.attrs || cfg.attrs) };

    while (exp >= expNext) {
      exp -= expNext;
      level++;
      expNext = this.calcExpNext(level);
      attrs.str += g.str;
      attrs.int += g.int;
      attrs.agi += g.agi;
      attrs.vit += g.vit;
      attrs.spi += g.spi;
      baseHp += g.hp;
      baseQi += g.qi;
      leveled = true;
    }

    if (leveled) {
      this.update({
        level, exp, expNext, attrs,
        baseMaxHp: baseHp,
        baseMaxQi: baseQi,
        maxHp: baseHp,
        maxQi: baseQi,
        hp: baseHp,
        qi: baseQi,
      });
      this.recalcPower();
      this._refreshSkillUnlocks();
      this._events.emit('levelup', level);
      this.checkAchievements();
    }
    return leveled;
  }

  /** 技能解锁：按熔炉层（docs/10 D10） */
  _refreshSkillUnlocks() {
    const layer = this._state.maxUnlockedLayer || this._state.forgeLayer || 1;
    const skills = { ...this._state.skills };
    let changed = false;
    Object.entries(SKILLS).forEach(([id, skill]) => {
      const cur = skills[id] || { unlocked: false, level: 0 };
      if (!cur.unlocked && layer >= skill.unlockLayer) {
        skills[id] = { ...cur, unlocked: true, level: Math.max(1, cur.level || 0) };
        changed = true;
      }
    });
    if (changed) this.set('skills', skills);
  }

  addExp(amount) {
    const mult = this.getRebirthInfo().expMult;
    this.set('exp', this._state.exp + Math.floor(amount * mult));
    this.checkLevelUp();
  }

  addGold(amount) {
    const st = this.getStats();
    const mult = 1 + (this._state.goldBonus || 0) + (st.chopEff || 0);
    const gain = Math.floor(amount * mult);
    this.set('gold', this._state.gold + gain);
    this._events.emit('gold:change', gain);
    return gain;
  }

  addKill() {
    this.set('totalKills', this._state.totalKills + 1);
    this.addDailyProgress('kills', 1);
    this.checkAchievements();
  }

  /** 推进熔炉层（首版 1-30 层封顶，docs/01 §3.1.2）；只有挑战最高已解锁层才会推进 */
  advanceForge() {
    const s = this._state;
    if (s.forgeLayer < s.maxUnlockedLayer) return;
    const next = Math.min(s.forgeLayer + 1, FORGE.MAX_LAYER);
    if (next === s.forgeLayer) return;
    this.update({ forgeLayer: next, maxUnlockedLayer: Math.max(s.maxUnlockedLayer, next) });
    this.addDailyProgress('forgeAdv', 1);
    this._refreshSkillUnlocks();
    this.checkAchievements();
  }

  /** 选择挑战层数（1 ~ 最高已解锁层），用于回退刷养成 */
  setForgeLayer(layer) {
    const s = this._state;
    const v = Math.min(Math.max(1, Math.floor(layer) || 1), s.maxUnlockedLayer);
    if (v === s.forgeLayer) return v;
    this.set('forgeLayer', v);
    this._refreshSkillUnlocks();
    return v;
  }

  /** 记录阶段 BOSS 通关（layer=10/20/30） */
  recordStageBossCleared(layer) {
    const cleared = Math.max(this._state.stageBossCleared || 0, layer);
    this.set('stageBossCleared', cleared);
    if (cleared >= FORGE.MAX_LAYER) {
      // 通关第 30 层阶段 BOSS：层数停在 30，可反复刷
      this.set('maxUnlockedLayer', FORGE.MAX_LAYER);
    }
    this.checkAchievements();
  }

  /* ==================== 装备 ==================== */

  /** 穿戴装备（equipment 与 inventory 同步，equipment 只保留已穿戴） */
  equipItem(item) {
    if (!item || !EQUIP_SLOTS.includes(item.slot)) return false;
    const inv = this._state.inventory.map(e => ({ ...e }));
    let target = inv.find(e => e.id === item.id);
    if (!target) {
      target = { ...item, equipped: false };
      inv.push(target);
    }
    inv.forEach(e => {
      if (e.slot === item.slot) e.equipped = false;
    });
    target.equipped = true;
    this.update({ inventory: inv, equipment: inv.filter(e => e.equipped) });
    this.recalcPower();
    this._events.emit('equip:changed', target);
    return true;
  }

  unequipItem(itemId) {
    const inv = this._state.inventory.map(e =>
      e.id === itemId ? { ...e, equipped: false } : e
    );
    this.update({ inventory: inv, equipment: inv.filter(e => e.equipped) });
    this.recalcPower();
    this._events.emit('equip:changed', null);
  }

  /**
   * 添加物品到背包（背包上限 INVENTORY.MAX）
   * 满包时：先自动分解一件未穿戴的白/绿装腾位；没有可分解的低品质装备则直接分解新掉落。
   * @returns {{added: boolean, decomposed?: object}}
   */
  addToInventory(item) {
    const inv = [...this._state.inventory];
    if (inv.length >= INVENTORY.MAX) {
      const candidates = inv
        .filter(e => !e.equipped && QUALITY_ORDER.indexOf(e.quality) <= 1)
        .sort((a, b) => QUALITY_ORDER.indexOf(a.quality) - QUALITY_ORDER.indexOf(b.quality));
      const victim = candidates[0];
      if (!victim) {
        const rewards = this._grantDecompose(item);
        this._events.emit('inventory:overflow', { item, rewards, kept: false });
        return { added: false, decomposed: rewards };
      }
      this.set('inventory', inv.filter(e => e.id !== victim.id));
      const rewards = this._grantDecompose(victim);
      this._events.emit('inventory:overflow', { item: victim, rewards, kept: true });
    }
    const next = [...this._state.inventory, { ...item, equipped: false }];
    this.set('inventory', next);
    this._events.emit('loot:acquired', item);
    this.addDailyProgress('equipDrop', 1);
    this.checkAchievements();
    return { added: true };
  }

  removeFromInventory(itemId) {
    const inv = this._state.inventory.filter(e => e.id !== itemId);
    this.update({ inventory: inv, equipment: inv.filter(e => e.equipped) });
    this.recalcPower();
  }

  /** 分解奖励（docs/02 §7.9 单一权威表） */
  decomposeRewards(item) {
    const base = DECOMPOSE_TABLE[item.quality] || {};
    const out = {};
    Object.entries(base).forEach(([k, v]) => {
      if (typeof v === 'number' && !k.startsWith('refund')) out[k] = v;
    });
    const level = item.refineLevel || 0;
    const spent = REFINE.STONE_COSTS.slice(0, level).reduce((a, b) => a + b, 0);
    if (level >= DECOMPOSE_HIGH_REFINE.minRefine && spent > 0
      && Math.random() < DECOMPOSE_HIGH_REFINE.refundChance) {
      out.refineStones = (out.refineStones || 0)
        + Math.max(1, Math.floor(spent * DECOMPOSE_HIGH_REFINE.refundRatio));
    }
    if (base.refundChance && spent > 0 && Math.random() < base.refundChance) {
      out.refineStones = (out.refineStones || 0) + Math.floor(spent * base.refundRatio);
    }
    return out;
  }

  _grantDecompose(item) {
    const rewards = this.decomposeRewards(item);
    Object.entries(rewards).forEach(([k, v]) => this.addMaterial(k, v));
    return rewards;
  }

  /** 分解一件未穿戴装备 */
  decomposeItem(itemId) {
    const item = this._state.inventory.find(e => e.id === itemId);
    if (!item) return { ok: false, reason: '物品不存在' };
    if (item.equipped) return { ok: false, reason: '已穿戴装备需先卸下' };
    this.removeFromInventory(itemId);
    const rewards = this._grantDecompose(item);
    this._events.emit('item:decomposed', { item, rewards });
    return { ok: true, rewards };
  }

  /* ==================== 材料与消耗品 ==================== */

  addMaterial(key, amount) {
    if (!MATERIAL_KEYS.includes(key) || !amount) return;
    this.set(key, Math.max(0, (this._state[key] || 0) + amount));
    // 灵韵石碎片合成：10 碎片 = 1 灵韵石
    if (key === 'lingyunShards' && this._state.lingyunShards >= LINGYUN_SHARDS_PER_STONE) {
      const stones = Math.floor(this._state.lingyunShards / LINGYUN_SHARDS_PER_STONE);
      this.update({
        lingyunShards: this._state.lingyunShards - stones * LINGYUN_SHARDS_PER_STONE,
        lingyunStones: (this._state.lingyunStones || 0) + stones,
      });
    }
  }

  addConsumable(id, amount = 1) {
    if (!CONSUMABLES[id]) return false;
    const cur = this._state.consumables[id] || 0;
    this.set('consumables', { ...this._state.consumables, [id]: Math.max(0, cur + amount) });
    return true;
  }

  /** 使用消耗品 */
  useConsumable(id) {
    const def = CONSUMABLES[id];
    const cur = this._state.consumables[id] || 0;
    if (!def || cur <= 0) return { ok: false, reason: '数量不足' };
    const use = def.use || {};
    if (use.hpPct) this.recoverHp(use.hpPct);
    if (use.qi) this.recoverQi(use.qi);
    if (use.exp) this.addExp(use.exp);
    if (use.gold) this.addGold(use.gold);
    if (use.luckyNext) this.set('luckyNext', true);
    if (use.revive) this.set('reviveArmed', true);
    this.set('consumables', { ...this._state.consumables, [id]: cur - 1 });
    this._events.emit('consumable:used', id);
    return { ok: true };
  }

  /* ==================== 战斗状态 ==================== */

  recoverHp(ratio) {
    const s = this._state;
    this.set('hp', Math.min(s.maxHp, s.hp + Math.floor(s.maxHp * ratio)));
  }

  recoverQi(amount) {
    const s = this._state;
    this.set('qi', Math.min(s.maxQi, s.qi + amount));
  }

  consumeQi(amount) {
    this.set('qi', Math.max(0, this._state.qi - amount));
  }

  /** 单次战斗真气消耗（docs/02 §13.4：3 + 等级×0.1，坐骑可减免） */
  getChopQiCost() {
    const base = 3 + (this._state.level || 1) * 0.1;
    const reduce = this.getStats().qiCostReduce || 0;
    return Math.max(0.1, base * (1 - Math.min(0.5, reduce)));
  }

  /** 真气自然恢复（docs/02 §13.3：每秒恢复上限的 2%，宠物可加成） */
  tickNaturalQi(dtSec = 1) {
    const s = this._state;
    const max = s.maxQi || 0;
    if (max <= 0 || s.qi >= max) return 0;
    const pct = this.getStats().qiRegenPct || 0;
    const gain = max * COMBAT.QI_REGEN_RATE * (1 + pct) * dtSec;
    const next = Math.min(max, s.qi + gain);
    this.set('qi', next);
    return next - s.qi;
  }

  /** 生命自然恢复（非战斗状态每秒恢复最大生命的 1%） */
  tickNaturalHp(dtSec = 1) {
    if (this._inBattle) return 0;
    const s = this._state;
    const max = s.maxHp || 0;
    if (max <= 0 || s.hp >= max) return 0;
    const next = Math.min(max, s.hp + max * (COMBAT.HP_REGEN_RATE || 0.01) * dtSec);
    this.set('hp', next);
    return next - s.hp;
  }

  /** 战斗进行中暂停自然回血，避免战斗内外的生命口径互相覆盖 */
  beginBattle() { this._inBattle = true; }
  endBattle() { this._inBattle = false; }

  /** 战斗失败后的生命结算：回复 LOSE_HP_RECOVER，并保证不低于 LOSE_HP_FLOOR */
  applyLoseHp() {
    this.recoverHp(COMBAT.LOSE_HP_RECOVER);
    const s = this._state;
    const floor = Math.floor(s.maxHp * (COMBAT.LOSE_HP_FLOOR || 0.5));
    if (s.hp < floor) this.set('hp', floor);
  }

  /** 战斗用属性（主伤害取物攻/魔攻较高者，与 BattleScene 口径一致） */
  getCombatStats() {
    const s = this._state;
    const st = this.getStats();
    const comboBonus = Math.min(Math.floor((s.comboCount || 0) / 10) * 0.01, 0.1);
    const rebirth = this.getRebirthInfo();
    return {
      atk: st.classAtk,
      atkPhys: st.atk,
      atkMag: st.matk,
      def: st.def,
      mdef: st.mdef,
      maxHp: st.maxHp,
      maxQi: st.maxQi,
      element: s.element,
      critRate: Math.min(1, st.critRate + comboBonus),
      critDmgMult: st.critDmgMult,
      atkMult: (1 + (s.atkBonus || 0)) * (1 + (st.dmgPct || 0)),
      dmgReduceMult: Math.max(0.2, 1 - st.dmgReduce),
      lifeStealRate: st.lifeSteal,
      thornsRate: st.thorns,
      thornsChance: st.thornsChance,
      thornsMult: st.thornsMult,
      doubleDmgChance: st.doubleDmgChance,
      slowChance: st.slowChance,
      slowMult: st.slowMult,
      slowTurns: st.slowTurns,
      hpRegen: s.hpRegen || 0,
      fireBonus: s.fireBonus || 0,
      elemAtk: st.elemAtk,
      elemRes: st.elemRes,
      comboCap: Math.min(COMBO_HARD_CAP, rebirth.comboCap + (st.comboCapBonus || 0)),
      comboBuffer: 3 + (st.comboBuffer || 0),
      dropQualityFloor: st.dropQualityFloor || 0,
      rareDropPct: st.rareDropPct || 0,
      chopEff: st.chopEff || 0,
      comboRefineStone: st.comboRefineStone || 0,
      comboBonus,
    };
  }

  /* ==================== 连击 ==================== */

  addCombo() {
    const cap = this.getCombatStats().comboCap;
    const newCombo = Math.min((this._state.comboCount || 0) + 1, cap);
    const newMax = Math.max(newCombo, this._state.maxCombo || 0);
    this.update({ comboCount: newCombo, maxCombo: newMax, forgeCombo: newCombo });
    return newCombo;
  }

  resetCombo() {
    this.update({ comboCount: 0, forgeCombo: 0 });
  }

  /* ==================== 构筑（当日生效） ==================== */

  /** 生成三选一候选（docs/01 §3.1.3：三项 + 推荐标记） */
  getConstructionPool(count = CONSTRUCTION.CHOICE_COUNT) {
    const picked = this._state.constructionChoices || [];
    const available = CONSTRUCTION_CHOICES.filter(c => !picked.includes(c.id));
    const pool = [];
    const src = [...available];
    while (pool.length < count && src.length > 0) {
      pool.push(src.splice(Math.floor(Math.random() * src.length), 1)[0]);
    }
    const recommendedId = this._recommendConstruction(pool);
    return pool.map(c => ({ ...c, recommended: c.id === recommendedId }));
  }

  /** 推荐依据：当前生命比例、暴击率与等级阶段（docs/01 §3.1.3） */
  _recommendConstruction(pool) {
    if (pool.length === 0) return null;
    const s = this._state;
    const st = this.getStats();
    const hpRatio = s.maxHp > 0 ? s.hp / s.maxHp : 1;
    const prefer = (category, field) => {
      const hit = pool.find(c => c.category === category && (!field || c.effectField === field));
      return hit ? hit.id : null;
    };
    if (hpRatio < 0.6) return prefer('defense') || pool[0].id;
    if (st.critRate < 0.25) return prefer('attack', 'critBonus') || prefer('attack') || pool[0].id;
    return prefer('attack', 'atkBonus') || prefer('attack') || pool[0].id;
  }

  /** 应用一次构筑选择 */
  applyConstruction(choice) {
    if (!choice) return false;
    const s = this._state;
    const cur = s[choice.effectField] || 0;
    if (cur >= choice.maxCap) return false;
    const next = Math.min(cur + choice.effectValue, choice.maxCap);
    this.update({
      [choice.effectField]: next,
      constructionChoices: [...(s.constructionChoices || []), choice.id],
      buildChoiceCount: (s.buildChoiceCount || 0) + 1,
    });
    this.recalcPower();
    this._events.emit('construction:chosen', choice);
    return true;
  }

  /** 当前激活的装备词条流派（docs/01 §3.1.3.1） */
  getBuildTags() {
    const st = this.getStats();
    const s = this._state;
    return BUILD_TAGS.map(tag => {
      const affixHit = tag.affixKeys.some(k => st.affixKeys.includes(k));
      const setHit = tag.setKeys.some(k => (st.setEffects[k] || 0) > 0);
      const buildHit = tag.buildFields.some(f => (s[f] || 0) > 0);
      const sources = [affixHit && '装备词条', setHit && '套装', buildHit && '构筑'].filter(Boolean);
      return {
        id: tag.id,
        name: tag.name,
        icon: tag.icon,
        desc: tag.desc,
        active: sources.length >= 2,
        sources,
        hint: `再命中 1 类来源即可激活（${tag.desc}）`,
      };
    });
  }

  /* ==================== 宠物 / 翅膀 / 坐骑 ==================== */

  acquirePet(petId) {
    if (!PETS.find(p => p.id === petId)) return false;
    const owned = [...this._state.ownedPets];
    if (owned.includes(petId)) return false;
    owned.push(petId);
    this.set('ownedPets', owned);
    this._events.emit('pet:acquired', petId);
    return true;
  }

  equipPet(petId) {
    if (petId && !this._state.ownedPets.includes(petId)) {
      this._events.emit('error', '尚未获得该宠物！');
      return false;
    }
    this.set('petId', petId || null);
    this.recalcPower();
    return true;
  }

  hasPet(petId) { return this._state.ownedPets.includes(petId); }

  acquireMount(mountId) {
    if (!MOUNTS.find(m => m.id === mountId)) return false;
    const owned = [...this._state.ownedMounts];
    if (owned.includes(mountId)) return false;
    owned.push(mountId);
    this.set('ownedMounts', owned);
    this._events.emit('mount:acquired', mountId);
    return true;
  }

  equipMount(mountId) {
    if (mountId && !this._state.ownedMounts.includes(mountId)) {
      this._events.emit('error', '尚未获得该坐骑！');
      return false;
    }
    this.set('mountId', mountId || null);
    this.recalcPower();
    return true;
  }

  hasMount(mountId) { return this._state.ownedMounts.includes(mountId); }

  /** 翅膀信息（名称按职业区分，docs/02 §8.1） */
  getWingInfo() {
    const tier = this._state.wingTier || 0;
    const names = WING_NAMES[this._state.classId] || WING_NAMES.sword;
    const cur = WING_TIERS.find(t => t.tier === tier) || null;
    const upgrade = tier === 0 ? WING_ACQUIRE : WING_UPGRADES.find(u => u.from === tier) || null;
    return {
      tier,
      name: cur ? names[tier - 1] : '未拥有',
      cur,
      upgrade,
      blessing: this._state.wingBlessing || 0,
      blessingMax: WING_BLESSING_MAX,
      feathers: this._state.wingFeathers || 0,
      gold: this._state.gold || 0,
    };
  }

  /** 翅膀获取/进阶（docs/02 §8.3；失败不降阶，祝福值满 100 必成） */
  upgradeWing() {
    const info = this.getWingInfo();
    const up = info.upgrade;
    if (!up) return { ok: false, reason: '已达最高阶' };
    if (info.feathers < up.feathers) return { ok: false, reason: '灵韵之羽不足' };
    if (info.gold < up.gold) return { ok: false, reason: '金币不足' };

    this.update({
      wingFeathers: info.feathers - up.feathers,
      gold: info.gold - up.gold,
    });
    const blessing = info.blessing;
    const rate = up.rate ?? 1;
    const guaranteed = up.blessingPerFail > 0 && blessing >= WING_BLESSING_MAX;
    const success = guaranteed || Math.random() < rate;
    if (success) {
      this.update({ wingTier: info.tier + 1, wingBlessing: 0 });
    } else {
      this.set('wingBlessing', blessing + (up.blessingPerFail || 0));
    }
    this.recalcPower();
    this._events.emit('wing:upgraded', { success, tier: this._state.wingTier });
    return { ok: true, success, tier: this._state.wingTier };
  }

  /* ==================== 元素 ==================== */

  switchElement(newElement) {
    if (this._state.element === newElement) return true;
    if (!ELEMENTS[newElement]) {
      this._events.emit('error', '无效的元素！');
      return false;
    }
    if (this._state.elementStones < 1) {
      this._events.emit('error', '元素石不足！');
      return false;
    }
    this.update({ elementStones: this._state.elementStones - 1, element: newElement });
    this._events.emit('element:switched', newElement);
    return true;
  }

  /* ==================== 每日 / 成就 ==================== */

  /** 每日重置（本地 0 点）：清空副本次数、每日任务进度与当日构筑 */
  refreshDaily(date = new Date()) {
    const key = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    if ((this._state.dailyReset || 0) >= key) return false;
    const patch = {
      dailyReset: key,
      dungeonRuns: {},
      dailyQuests: {},
      dailyCounters: {},
      constructionChoices: [],
    };
    BUILD_FIELDS.forEach(f => { patch[f] = 0; });
    this.update(patch);
    this.recalcPower();
    this._events.emit('daily:reset');
    return true;
  }

  addDailyProgress(type, amount) {
    if (!amount) return;
    const counters = { ...(this._state.dailyCounters || {}) };
    counters[type] = (counters[type] || 0) + amount;
    this.set('dailyCounters', counters);
  }

  getDailyQuests() {
    const counters = this._state.dailyCounters || {};
    const claimed = this._state.dailyQuests || {};
    return DAILY_QUESTS.map(q => {
      const progress = counters[q.condition.type] || 0;
      return {
        ...q,
        progress: Math.min(progress, q.condition.value),
        done: progress >= q.condition.value,
        claimed: !!claimed[q.id],
      };
    });
  }

  claimDailyQuest(id) {
    const quest = this.getDailyQuests().find(q => q.id === id);
    if (!quest) return { ok: false, reason: '任务不存在' };
    if (quest.claimed) return { ok: false, reason: '已领取' };
    if (!quest.done) return { ok: false, reason: '未达成' };
    this.set('dailyQuests', { ...(this._state.dailyQuests || {}), [id]: true });
    this._grantRewards(quest.rewards);
    this._events.emit('daily:claimed', quest);
    return { ok: true, rewards: quest.rewards };
  }

  _grantRewards(rewards = {}) {
    if (rewards.gold) this.addGold(rewards.gold);
    if (rewards.jade) this.set('jade', (this._state.jade || 0) + rewards.jade);
    if (rewards.exp) this.addExp(rewards.exp);
    MATERIAL_KEYS.forEach(k => {
      if (rewards[k]) this.addMaterial(k, rewards[k]);
    });
    if (rewards.pet) this.acquirePet(rewards.pet);
    if (rewards.mount) this.acquireMount(rewards.mount);
  }

  _achievementProgress(ach) {
    const s = this._state;
    const c = ach.condition;
    switch (c.type) {
      case 'kills': return s.totalKills || 0;
      case 'level': return s.level || 1;
      case 'orangeEquip': return (s.inventory || []).some(e => e.quality === 'orange') ? 1 : 0;
      case 'forgeLayer': return s.maxUnlockedLayer || 1;
      case 'forgeCleared': return (s.stageBossCleared || 0) >= FORGE.MAX_LAYER ? 1 : 0;
      case 'bossKill': return s.bossKills || 0;
      case 'rebirth': return s.rebirth || 0;
      default: return 0;
    }
  }

  /** 检查成就解锁（返回本次新解锁的成就） */
  checkAchievements() {
    const unlocked = [];
    const ach = { ...(this._state.achievements || {}) };
    let changed = false;
    ACHIEVEMENTS.forEach(a => {
      if (ach[a.id]) return;
      if (this._achievementProgress(a) >= a.condition.value) {
        ach[a.id] = { unlocked: true, claimed: false };
        unlocked.push(a);
        changed = true;
      }
    });
    if (changed) {
      this.set('achievements', ach);
      unlocked.forEach(a => this._events.emit('achievement:unlocked', a));
    }
    return unlocked;
  }

  getAchievements() {
    const ach = this._state.achievements || {};
    return ACHIEVEMENTS.map(a => ({
      ...a,
      progress: Math.min(this._achievementProgress(a), a.condition.value),
      unlocked: !!ach[a.id],
      claimed: !!(ach[a.id] && ach[a.id].claimed),
    }));
  }

  claimAchievement(id) {
    const ach = this._state.achievements || {};
    const def = ACHIEVEMENTS.find(a => a.id === id);
    if (!def || !ach[id] || ach[id].claimed) return { ok: false, reason: '不可领取' };
    this.set('achievements', { ...ach, [id]: { ...ach[id], claimed: true } });
    this._grantRewards(def.rewards);
    this._events.emit('achievement:claimed', def);
    return { ok: true, rewards: def.rewards };
  }

  /* ==================== 副本 / BOSS ==================== */

  getDungeonRunsLeft(dungeonId, dailyLimit = 0) {
    const extra = this.getStats().dungeonExtra || 0;
    const limit = dailyLimit > 0 ? dailyLimit + extra : 0;
    if (!limit) return Infinity;
    const used = (this._state.dungeonRuns || {})[dungeonId] || 0;
    return Math.max(0, limit - used);
  }

  consumeDungeonRun(dungeonId) {
    const runs = { ...(this._state.dungeonRuns || {}) };
    runs[dungeonId] = (runs[dungeonId] || 0) + 1;
    this.set('dungeonRuns', runs);
    this.addDailyProgress('dungeon', 1);
  }

  recordBossTry() {
    this.addDailyProgress('bossTry', 1);
  }

  /** 世界 BOSS 奖励：每个 BOSS 每日只能领取一次（修复"击杀后血量不重置可反复领奖"） */
  canClaimBossReward(bossId) {
    return !((this._state.dailyCounters || {})[`bossReward_${bossId}`] > 0);
  }

  claimBossReward(bossId) {
    if (!this.canClaimBossReward(bossId)) return false;
    this.addDailyProgress(`bossReward_${bossId}`, 1);
    this.set('bossKills', (this._state.bossKills || 0) + 1);
    this.checkAchievements();
    return true;
  }

  /* ==================== 转生（docs/02 §6） ==================== */

  getRebirthInfo() {
    const cur = this._state.rebirth || 0;
    const stage = REBIRTH_STAGES.find(s => s.rebirth === cur + 1) || null;
    const curStage = REBIRTH_STAGES.find(s => s.rebirth === cur) || null;
    return {
      rebirth: cur,
      name: curStage ? curStage.name : REBIRTH_BASE.name,
      comboCap: curStage ? curStage.comboCap : REBIRTH_BASE.comboCap,
      expMult: curStage ? curStage.expMult : REBIRTH_BASE.expMult,
      next: stage,
      pointsTotal: this._state.rebirthPointsTotal || 0,
      pointsUsed: Object.values(this._state.rebirthAttrBonus || {}).reduce((a, b) => a + b, 0),
      attrBonus: { ...(this._state.rebirthAttrBonus || {}) },
      pills: this._state.tribulationPills || 0,
    };
  }

  /** 转生条件检查（熔炉层数 + 全套装备淬炼/品质 + 渡劫丹；2026-12-28 用户裁定口径） */
  canRebirth() {
    const info = this.getRebirthInfo();
    const stage = info.next;
    if (!stage) return { ok: false, reason: '已达最高转生' };
    if ((this._state.maxUnlockedLayer || 1) < stage.forgeLayer
      || (this._state.stageBossCleared || 0) < stage.forgeLayer) {
      return { ok: false, reason: `需要通关熔炉第 ${stage.forgeLayer} 层阶段BOSS` };
    }
    const equipped = this._state.equipment || [];
    const need = EQUIP_SLOTS.every(slot => {
      const item = equipped.find(e => e.slot === slot);
      if (!item) return false;
      const qIdx = QUALITY_ORDER.indexOf(item.quality);
      const needIdx = QUALITY_ORDER.indexOf(stage.equipQuality);
      return qIdx >= needIdx && (item.refineLevel || 0) >= stage.equipRefine;
    });
    if (!need) {
      return { ok: false, reason: `需要全套 +${stage.equipRefine} ${stage.equipQuality === 'orange' ? '橙装' : '紫装'}（8 槽）` };
    }
    if (info.pills < stage.pills) {
      return { ok: false, reason: `渡劫丹不足（${info.pills}/${stage.pills}）` };
    }
    return { ok: true, stage };
  }

  /** 渡劫转生：失败不降级、材料不退（docs/02 §6.2） */
  attemptRebirth() {
    const check = this.canRebirth();
    if (!check.ok) return check;
    const stage = check.stage;
    this.set('tribulationPills', (this._state.tribulationPills || 0) - stage.pills);
    const success = Math.random() < stage.rate;
    if (!success) {
      this._events.emit('rebirth:failed', stage);
      return { ok: true, success: false, stage };
    }

    const cfg = CLASS_BASE[this._state.classId] || CLASS_BASE.sword;
    const bonus = this._state.rebirthAttrBonus || { str: 0, int: 0, agi: 0, vit: 0, spi: 0 };
    this.update({
      rebirth: stage.rebirth,
      rebirthPointsTotal: (this._state.rebirthPointsTotal || 0) + stage.points,
      level: 1,
      exp: 0,
      expNext: this.calcExpNext(1),
      attrs: {
        str: cfg.attrs.str + (bonus.str || 0),
        int: cfg.attrs.int + (bonus.int || 0),
        agi: cfg.attrs.agi + (bonus.agi || 0),
        vit: cfg.attrs.vit + (bonus.vit || 0),
        spi: cfg.attrs.spi + (bonus.spi || 0),
      },
      baseMaxHp: cfg.hp,
      baseMaxQi: cfg.qi,
      hp: cfg.hp,
      qi: cfg.qi,
    });
    // 一转赠送独角兽（docs/02 §10.1）
    if (stage.rebirth === 1) this.acquireMount('mount_unicorn');
    this.recalcPower();
    this._events.emit('rebirth:success', stage);
    this.checkAchievements();
    return { ok: true, success: true, stage };
  }

  /** 分配转生属性点（五维自由加点） */
  allocateRebirthPoint(attr) {
    const info = this.getRebirthInfo();
    if (!['str', 'int', 'agi', 'vit', 'spi'].includes(attr)) {
      return { ok: false, reason: '无效属性' };
    }
    if (info.pointsTotal - info.pointsUsed <= 0) {
      return { ok: false, reason: '没有可用属性点' };
    }
    const bonus = { ...(this._state.rebirthAttrBonus || {}) };
    bonus[attr] = (bonus[attr] || 0) + 1;
    const attrs = { ...this._state.attrs };
    attrs[attr] = (attrs[attr] || 0) + 1;
    this.update({ rebirthAttrBonus: bonus, attrs });
    this.recalcPower();
    return { ok: true };
  }

  /* ==================== 离线收益 ==================== */

  recordBattleIncome(gold, exp) {
    const now = Date.now();
    const prev = this._state.onlineStats;
    const WINDOW = 24 * 3600 * 1000;
    if (!prev || now - prev.since > WINDOW) {
      this.set('onlineStats', { gold: Math.max(0, gold || 0), exp: Math.max(0, exp || 0), since: now });
      return;
    }
    this.set('onlineStats', {
      gold: (prev.gold || 0) + Math.max(0, gold || 0),
      exp: (prev.exp || 0) + Math.max(0, exp || 0),
      since: prev.since,
    });
  }

  /** 离线收益（docs/02 §24.4；坐骑可提高离线效率） */
  getOfflineRewards(now = Date.now()) {
    const last = this._state.lastSaveTime;
    if (!last || now <= last) return null;
    const ms = now - last;
    if (ms < OFFLINE.MIN_MINUTES * 60 * 1000) return null;

    const maxMs = OFFLINE.MAX_HOURS * 3600 * 1000;
    const effectiveMs = Math.min(ms, maxMs);
    const hours = effectiveMs / 3600000;

    const stats = this._state.onlineStats;
    let goldPerHour = OFFLINE.GOLD_PER_HOUR_BASE;
    let expPerHour = OFFLINE.EXP_PER_HOUR_BASE;
    if (stats && stats.since) {
      const spanHours = Math.max((now - stats.since) / 3600000, 0);
      if (spanHours >= 1 / 60) {
        goldPerHour = (stats.gold || 0) / spanHours;
        expPerHour = (stats.exp || 0) / spanHours;
      }
    }
    const rate = OFFLINE.RATE * (1 + (this.getStats().offlineRate || 0));

    return {
      gold: Math.floor(goldPerHour * hours * rate),
      exp: Math.floor(expPerHour * hours * rate),
      hours,
      ms,
    };
  }

  clearOfflineTimer(now = Date.now()) {
    this.set('lastSaveTime', now);
  }

  /* ==================== 掉落辅助 ==================== */

  /** 词条解析（供 UI 展示） */
  static parseAffix(affix) {
    return parseAffix(affix);
  }

  /** 掉落率上限保护 */
  static get maxInventory() {
    return INVENTORY.MAX;
  }

  /** 掉落品质权重（构筑 qualityBonus 提升高品质权重；掉落品质下限由宠物提供） */
  getLootQualityWeights() {
    const bonus = this._state.qualityBonus || 0;
    const w = { ...LOOT.QUALITY_WEIGHTS };
    if (bonus > 0) {
      const shift = Math.min(bonus, 0.5);
      const lowSum = w.white + w.green;
      const moved = lowSum * shift;
      w.white -= moved * (w.white / lowSum);
      w.green -= moved * (w.green / lowSum);
      w.blue += moved * 0.4;
      w.purple += moved * 0.4;
      w.orange += moved * 0.2;
    }
    return w;
  }
}
