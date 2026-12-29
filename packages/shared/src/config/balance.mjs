/**
 * 数值口径单一实现（客户端 GameState 与 server.js 共用）
 * 权威来源：docs/02 §4.2 每点收益、§24.1 战力公式、docs/10 D1/D5/D16。
 * 本文件必须是纯函数、无 DOM / Pixi 依赖，server.js 通过 require() 加载同一份实现，
 * 保证「服务端重算」与客户端完全一致（避免 /api/save 因战力口径偏差被 400 拒绝）。
 */
import { ATTR, COMBAT, REFINE } from './constants.js';
import { EQUIP_SETS, SET_ID_BY_NAME, PETS, WING_TIERS, MOUNTS } from './data.js';

const ELEM_ATK_KEYS = ['fireDmg', 'iceDmg', 'thunderDmg', 'windDmg', 'darkDmg', 'holyDmg', 'earthDmg', 'waterDmg', 'allDmg'];
const ELEM_RES_KEYS = ['fireRes', 'iceRes', 'thunderRes', 'windRes', 'darkRes', 'earthRes', 'waterRes'];

// 卓越词条（结构化 { key, value }）→ equipmentBonuses 输出字段；value 为百分比数值
const EXCELLENT_KEY_FIELDS = {
  critStrike: 'critPct',
  luckyPower: 'critDmgPct',
  armorPen: 'armorPen',
  lifeDrain: 'lifeSteal',
  qiCostReduce: 'qiCostReduce',
  goldBonus: 'goldBonus',
  expBonus: 'expBonus',
  attackSpeed: 'attackSpeed',
  defPct: 'defPct',
  mdefPct: 'mdefPct',
  hpPct: 'hpPct',
  rebirthDmgReduce: 'rebirthDmgReduce',
  elemDmgPct: 'elemDmgPct',
};

function isStructuredAffix(affix) {
  return !!affix && typeof affix === 'object' && !Array.isArray(affix);
}

/** 解析词条：'atk+5' 或 { key, value } → { key, val } */
export function parseAffix(affix) {
  if (isStructuredAffix(affix)) {
    const key = String(affix.key || '').trim();
    const val = Number(affix.value ?? affix.val);
    if (!/^[a-zA-Z]+$/.test(key) || !Number.isFinite(val)) return null;
    return { key, val };
  }
  const m = /^([a-zA-Z]+)\+(\d+(?:\.\d+)?)$/.exec(String(affix).trim());
  if (!m) return null;
  return { key: m[1], val: parseFloat(m[2]) };
}

/** 淬炼累计属性增幅（REFINE.POWER_PCT 下标 = 淬炼等级） */
export function refineMultiplier(refineLevel) {
  const lv = Math.max(0, Math.min(REFINE.MAX_LEVEL, Math.floor(Number(refineLevel) || 0)));
  return (REFINE.POWER_PCT[lv] || 100) / 100;
}

/** 装备词条汇总（只统计已穿戴装备；淬炼按 POWER_PCT 增幅基础战力与普通词条，卓越词条不受淬炼影响） */
export function equipmentBonuses(equipment) {
  const out = {
    atk: 0, matk: 0, def: 0, mdef: 0, hp: 0,
    critPct: 0, critDmgPct: 0, dmgReduce: 0, lifeSteal: 0, thorns: 0,
    armorPen: 0, qiCostReduce: 0, goldBonus: 0, expBonus: 0, attackSpeed: 0,
    defPct: 0, mdefPct: 0, hpPct: 0, rebirthDmgReduce: 0, elemDmgPct: 0,
    elemAtk: 0, elemRes: 0, power: 0,
    affixKeys: [],
    // 按元素分组的伤害词条（战斗时只有与玩家当前元素一致的部分生效）
    elemAtkByKey: {},
  };

  const applyAffix = (key, val) => {
    if (ELEM_ATK_KEYS.includes(key)) {
      out.elemAtk += val;
      out.elemAtkByKey[key] = (out.elemAtkByKey[key] || 0) + val;
      return;
    }
    if (ELEM_RES_KEYS.includes(key)) {
      out.elemRes += val;
      return;
    }
    if (EXCELLENT_KEY_FIELDS[key]) {
      out[EXCELLENT_KEY_FIELDS[key]] += val / 100;
      return;
    }
    if (key === 'crit') out.critPct += val / 100;
    else if (key === 'critDmg') out.critDmgPct += val / 100;
    else if (key === 'dmgReduce') out.dmgReduce += val / 100;
    else if (key === 'lifeSteal') out.lifeSteal += val / 100;
    else if (key === 'thorns') out.thorns += val / 100;
    else if (key === 'hp') out.hp += val;
    else if (key === 'atk') out.atk += val;
    else if (key === 'def') out.def += val;
    else if (key === 'mdef') out.mdef += val;
  };

  (equipment || []).forEach(e => {
    if (!e || !e.equipped) return;
    const lv = Math.max(0, Math.min(REFINE.MAX_LEVEL, Math.floor(Number(e.refineLevel) || 0)));
    const mult = refineMultiplier(lv);
    // 基础战力优先取 basePower；旧存档缺失时按当前淬炼等级反推基础值
    let basePower = Number(e.basePower);
    if (!Number.isFinite(basePower)) {
      const rawPower = Number(e.power) || 0;
      basePower = lv > 0 ? Math.round(rawPower * 100 / (REFINE.POWER_PCT[lv] || 100)) : rawPower;
    }
    out.power += Math.floor(basePower * mult);

    // 同一件装备的卓越词条同类型取最高值，不累加；普通词条按淬炼增幅
    const excellentBest = new Map();
    (e.affixes || []).forEach(affix => {
      const parsed = parseAffix(affix);
      if (!parsed) return;
      const { key, val } = parsed;
      out.affixKeys.push(key);
      if (isStructuredAffix(affix)) {
        const prev = excellentBest.get(key);
        if (prev === undefined || val > prev) excellentBest.set(key, val);
      } else {
        applyAffix(key, val * mult);
      }
    });
    excellentBest.forEach((val, key) => applyAffix(key, val));
  });
  return out;
}

/** 套装效果：满足件数的所有档位叠加（docs/02 §7.8；「不灭至尊」4 件明确标注叠加） */
export function setEffects(equipment) {
  const counts = {};
  (equipment || []).forEach(e => {
    if (!e || !e.equipped) return;
    const setId = e.setId || SET_ID_BY_NAME[e.setName] || e.setName;
    if (!setId) return;
    counts[setId] = (counts[setId] || 0) + 1;
  });
  const effects = {};
  const active = [];
  Object.entries(counts).forEach(([setId, count]) => {
    const set = EQUIP_SETS[setId];
    if (!set) return;
    Object.entries(set.bonus).forEach(([required, tier]) => {
      const need = parseInt(required, 10);
      if (count < need) return;
      active.push({ setId, name: set.name, required: need, desc: tier.desc });
      Object.entries(tier.effects || {}).forEach(([k, v]) => {
        effects[k] = (effects[k] || 0) + v;
      });
    });
  });
  return { effects, active, counts };
}

/** 宠物 / 翅膀 / 坐骑效果汇总 */
export function companionEffects(state) {
  const effects = {};
  const add = (src) => {
    if (!src) return;
    Object.entries(src).forEach(([k, v]) => {
      effects[k] = (effects[k] || 0) + v;
    });
  };
  const pet = PETS.find(p => p.id === state.petId);
  const mount = MOUNTS.find(m => m.id === state.mountId);
  const tier = WING_TIERS.find(t => t.tier === (state.wingTier || 0));
  if (pet) add(pet.effects);
  if (mount) add(mount.effects);
  if (tier) {
    add({
      dmgReduce: tier.dmgReduce,
      dmgPct: tier.dmgPct,
      chopEff: tier.chopEff,
      critPct: tier.critPct,
      hp: tier.hp,
    });
  }
  return effects;
}

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/**
 * 由存档状态计算派生属性（客户端 getStats / 服务端权威重算共用）
 * @param {object} state 存档状态（level/attrs/baseMaxHp/baseMaxQi/equipment/构筑字段/宠物翅膀坐骑）
 */
export function computeStats(state) {
  const attrs = state.attrs || {};
  const eq = equipmentBonuses(state.equipment);
  const { effects: setFx, active: activeSets } = setEffects(state.equipment);
  const comp = companionEffects(state);

  const sum = (key) => num(setFx[key]) + num(comp[key]);

  // 五维（转生属性点已写入 attrs；全属性% 在派生时乘算，不写回存档）
  const allAttrPct = sum('allAttrPct');
  const str = num(attrs.str) * (1 + allAttrPct);
  const int = num(attrs.int) * (1 + allAttrPct);
  const agi = num(attrs.agi) * (1 + allAttrPct);
  const vit = num(attrs.vit) * (1 + allAttrPct);
  const spi = num(attrs.spi) * (1 + allAttrPct);

  const atk = Math.floor((Math.floor(str * ATTR.ATK_PER_STR) + eq.atk) * (1 + sum('atkPct')));
  const matk = Math.floor((Math.floor(int * ATTR.MATK_PER_INT) + eq.matk) * (1 + sum('matkPct')));
  // 套装 defPct 对物防/魔防同时生效；卓越词条「铁壁/魔御」分别只作用于物防/魔防
  const def = Math.floor((Math.floor(vit * ATTR.PDEF_PER_VIT) + eq.def) * (1 + sum('defPct') + eq.defPct));
  const mdef = Math.floor((Math.floor(vit * ATTR.MDEF_PER_VIT) + eq.mdef) * (1 + sum('defPct') + eq.mdefPct));
  const maxHp = Math.floor((num(state.baseMaxHp) + eq.hp + sum('hp')) * (1 + sum('hpPct') + eq.hpPct));

  const critRate = Math.min(
    1,
    COMBAT.BASE_CRIT_RATE + agi * ATTR.CRIT_PER_AGI + eq.critPct
      + num(state.critBonus) + sum('critPct')
  );
  const critDmgMult = COMBAT.CRIT_DMG_MULT + num(state.critDmgBonus) + eq.critDmgPct + sum('critDmgPct');
  // 「转生·护体」仅转生后生效
  const rebirthDmgReduce = num(state.rebirth) > 0 ? eq.rebirthDmgReduce : 0;
  const dmgReduce = Math.min(
    0.8,
    num(state.dmgReduce) + eq.dmgReduce + sum('dmgReduce') + rebirthDmgReduce
  );
  const lifeSteal = Math.min(0.5, num(state.lifeSteal) + eq.lifeSteal + sum('lifeSteal'));
  const thorns = Math.min(0.5, num(state.thornsDmg) + eq.thorns);

  return {
    atk, matk, def, mdef, maxHp,
    // 职业主伤害：默认取物攻/魔攻较高者；弓修按混合伤害口径（2026-12-28 用户裁定）
    classAtk: state.classId === 'archer'
      ? Math.floor((atk + matk) / 2 + agi * ATTR.ATK_PER_AGI)
      : Math.max(atk, matk),
    // 真气上限：职业初始 + 等级成长（docs/10 D2）
    maxQi: Math.floor(num(state.baseMaxQi)),
    qiRegen: spi * ATTR.QI_REGEN_PER_SPI,
    qiRegenPct: sum('qiRegenPct'),
    critRate,
    critDmgMult,
    dmgReduce,
    lifeSteal,
    thorns,
    elemAtk: eq.elemAtk,
    elemAtkByKey: eq.elemAtkByKey,
    elemRes: eq.elemRes,
    equipPower: eq.power,
    affixKeys: eq.affixKeys,
    activeSets,
    setEffects: setFx,
    companionEffects: comp,
    // 战斗用附加效果
    dmgPct: sum('dmgPct'),
    doubleDmgChance: sum('doubleDmgChance'),
    thornsChance: sum('thornsChance'),
    thornsMult: sum('thornsMult') || 0.5,
    comboRefineStone: sum('comboRefineStone'),
    slowChance: sum('slowChance'),
    slowMult: sum('slowMult') || 0.7,
    slowTurns: sum('slowTurns') || 3,
    comboCapBonus: sum('comboCap'),
    comboBuffer: sum('comboBuffer'),
    dropQualityFloor: sum('dropQualityFloor'),
    rareDropPct: sum('rareDropPct'),
    chopEff: sum('chopEff'),
    // 卓越词条（灵韵词条）汇入的加算区
    armorPen: eq.armorPen,
    qiCostReduce: Math.min(1, sum('qiCostReduce') + eq.qiCostReduce),
    goldBonus: sum('goldBonus') + eq.goldBonus,
    expBonus: sum('expBonus') + eq.expBonus,
    attackSpeedPct: eq.attackSpeed,
    elemDmgPct: sum('elemDmgPct') + eq.elemDmgPct,
    offlineRate: sum('offlineRate'),
    offlineEquipDrop: sum('offlineEquipDrop'),
    dungeonExtra: sum('dungeonExtra'),
  };
}

/** 战力（docs/02 §24.1 线性加权式，docs/10 D1/D5） */
export function computePower(st) {
  const critPct = st.critRate * 100;
  return Math.floor(
    (st.atk + st.matk) * 1.2 +
    (st.def + st.mdef) * 0.8 +
    st.maxHp * 0.1 +
    critPct * st.critDmgMult * 0.5 +
    st.elemAtk * 2.0 +
    st.elemRes * 1.0 +
    st.equipPower
  );
}
