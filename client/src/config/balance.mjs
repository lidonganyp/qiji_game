/**
 * 数值口径单一实现（客户端 GameState 与 server.js 共用）
 * 权威来源：docs/02 §4.2 每点收益、§24.1 战力公式、docs/10 D1/D5/D16。
 * 本文件必须是纯函数、无 DOM / Pixi 依赖，server.js 通过 require() 加载同一份实现，
 * 保证「服务端重算」与客户端完全一致（避免 /api/save 因战力口径偏差被 400 拒绝）。
 */
import { ATTR, COMBAT } from './constants.js';
import { EQUIP_SETS, PETS, WING_TIERS, MOUNTS } from './data.js';

const ELEM_ATK_KEYS = ['fireDmg', 'iceDmg', 'thunderDmg', 'windDmg', 'darkDmg', 'holyDmg', 'earthDmg', 'waterDmg', 'allDmg'];
const ELEM_RES_KEYS = ['fireRes', 'iceRes', 'thunderRes', 'windRes', 'darkRes', 'earthRes', 'waterRes'];

/** 解析词条 'atk+5' → { key, val } */
export function parseAffix(affix) {
  const m = /^([a-zA-Z]+)\+(\d+(?:\.\d+)?)$/.exec(String(affix).trim());
  if (!m) return null;
  return { key: m[1], val: parseFloat(m[2]) };
}

/** 装备词条汇总（只统计已穿戴装备） */
export function equipmentBonuses(equipment) {
  const out = {
    atk: 0, matk: 0, def: 0, mdef: 0, hp: 0,
    critPct: 0, critDmgPct: 0, dmgReduce: 0, lifeSteal: 0, thorns: 0,
    elemAtk: 0, elemRes: 0, power: 0,
    affixKeys: [],
    // 按元素分组的伤害词条（战斗时只有与玩家当前元素一致的部分生效）
    elemAtkByKey: {},
  };
  (equipment || []).forEach(e => {
    if (!e || !e.equipped) return;
    out.power += Number(e.power) || Number(e.basePower) || 0;
    (e.affixes || []).forEach(affix => {
      const parsed = parseAffix(affix);
      if (!parsed) return;
      const { key, val } = parsed;
      out.affixKeys.push(key);
      if (ELEM_ATK_KEYS.includes(key)) {
        out.elemAtk += val;
        out.elemAtkByKey[key] = (out.elemAtkByKey[key] || 0) + val;
      }
      else if (ELEM_RES_KEYS.includes(key)) out.elemRes += val;
      else if (key === 'crit') out.critPct += val / 100;
      else if (key === 'critDmg') out.critDmgPct += val / 100;
      else if (key === 'dmgReduce') out.dmgReduce += val / 100;
      else if (key === 'lifeSteal') out.lifeSteal += val / 100;
      else if (key === 'thorns') out.thorns += val / 100;
      else if (key === 'hp') out.hp += val;
      else if (key === 'atk') out.atk += val;
      else if (key === 'def') out.def += val;
      else if (key === 'mdef') out.mdef += val;
    });
  });
  return out;
}

/** 套装效果：满足件数的所有档位叠加（docs/02 §7.8；「不灭至尊」4 件明确标注叠加） */
export function setEffects(equipment) {
  const counts = {};
  (equipment || []).forEach(e => {
    if (e && e.equipped && e.setName) counts[e.setName] = (counts[e.setName] || 0) + 1;
  });
  const effects = {};
  const active = [];
  Object.entries(counts).forEach(([name, count]) => {
    const set = EQUIP_SETS[name];
    if (!set) return;
    Object.entries(set.bonus).forEach(([required, tier]) => {
      if (count < parseInt(required, 10)) return;
      active.push({ name, required: parseInt(required, 10), desc: tier.desc });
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
  const def = Math.floor((Math.floor(vit * ATTR.PDEF_PER_VIT) + eq.def) * (1 + sum('defPct')));
  const mdef = Math.floor((Math.floor(vit * ATTR.MDEF_PER_VIT) + eq.mdef) * (1 + sum('defPct')));
  const maxHp = Math.floor((num(state.baseMaxHp) + eq.hp + sum('hp')) * (1 + sum('hpPct')));

  const critRate = Math.min(
    1,
    COMBAT.BASE_CRIT_RATE + agi * ATTR.CRIT_PER_AGI + eq.critPct
      + num(state.critBonus) + sum('critPct')
  );
  const critDmgMult = COMBAT.CRIT_DMG_MULT + num(state.critDmgBonus) + eq.critDmgPct + sum('critDmgPct');
  const dmgReduce = Math.min(0.8, num(state.dmgReduce) + eq.dmgReduce + sum('dmgReduce'));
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
    qiCostReduce: sum('qiCostReduce'),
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
