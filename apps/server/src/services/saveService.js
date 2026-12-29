/**
 * 存档服务：唯一写入口。
 * - validateSaveData：旧接口 /api/save 的服务端权威校验（从迁移前 server.js 原样迁入）
 * - persistPlayerState：v2 socket 会话的服务端主导落库（客户端不再写存档）
 */
import {
  computeStats, computePower, CLASS_BASE, CONSUMABLES, PETS, MOUNTS, REBIRTH_STAGES,
  EQUIP_SLOTS, CONSTRUCTION_CHOICES, E_POOL, EQUIP_SETS, AFFIX_META,
} from '@qiji/shared';
import * as savesRepo from '../db/repos/savesRepo.js';

const LEVEL_CAP = 600;
const LEVEL_START = 1;
const MAX_ITEM_POWER = 6000;
const MAX_EQUIPMENT = EQUIP_SLOTS.length;
const MAX_INVENTORY = 200;
const ECON_LIMITS = {
  gold: 1e9, jade: 1e7, refineStones: 1e7, elementStones: 1e7, petFood: 1e6,
  soulStoneShards: 1e7, soulStones: 1e7, skyStoneShards: 1e7, skyStones: 1e7,
  lingyunShards: 1e7, lingyunStones: 1e6, wingFeathers: 1e6, tribulationPills: 1e5,
};
const ATTR_KEYS = ['str', 'int', 'agi', 'vit', 'spi'];
const QUALITY_WHITELIST = new Set(['white', 'green', 'blue', 'purple', 'orange']);
const SLOT_WHITELIST = new Set(EQUIP_SLOTS);
const BASE_IDS = new Set(E_POOL.map(e => e.baseId));
const SET_IDS = new Set(Object.keys(EQUIP_SETS));
const WEAPON_TYPES = new Set(['sword', 'staff', 'bow']);
const GRADES = new Set(['normal', 'excellent']);
const AFFIX_KEYS = new Set(Object.keys(AFFIX_META));
const PET_IDS = new Set(PETS.map(p => p.id));
const MOUNT_IDS = new Set(MOUNTS.map(m => m.id));
const CONSUMABLE_IDS = new Set(Object.keys(CONSUMABLES));
const CONSTRUCTION_IDS = new Set(CONSTRUCTION_CHOICES.map(c => c.id));
const BUILD_FIELD_CAPS = {};
CONSTRUCTION_CHOICES.forEach(c => {
  BUILD_FIELD_CAPS[c.effectField] = Math.max(BUILD_FIELD_CAPS[c.effectField] || 0, c.maxCap);
});

function saveError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

function requireInt(value, code, min, max, fallback) {
  if (value === undefined || value === null) return fallback;
  const n = Number(value);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < min || n > max) {
    throw saveError(code, `字段取值非法（允许 ${min}~${max}）`);
  }
  return n;
}

function requireNum(value, code, min, max, fallback) {
  if (value === undefined || value === null) return fallback;
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) {
    throw saveError(code, `字段取值非法（允许 ${min}~${max}）`);
  }
  return n;
}

function validateItem(item, index) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} 不是对象`);
  }
  if (typeof item.name !== 'string' || item.name.length === 0 || item.name.length > 40) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} 名称非法`);
  }
  if (!SLOT_WHITELIST.has(item.slot)) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} 槽位非法：${item.slot}`);
  }
  if (!QUALITY_WHITELIST.has(item.quality)) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} 品质非法：${item.quality}`);
  }
  const power = Number(item.power ?? item.basePower ?? 0);
  if (!Number.isFinite(power) || power < 0 || power > MAX_ITEM_POWER) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} 战力超出合理范围：${power}`);
  }
  if (item.baseId !== undefined && item.baseId !== null) {
    if (typeof item.baseId !== 'string' || !BASE_IDS.has(item.baseId)) {
      throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} baseId 非法：${item.baseId}`);
    }
  }
  if (item.setId !== undefined && item.setId !== null) {
    if (typeof item.setId !== 'string' || !SET_IDS.has(item.setId)) {
      throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} setId 非法：${item.setId}`);
    }
  }
  if (item.weaponType !== undefined && item.weaponType !== null && !WEAPON_TYPES.has(item.weaponType)) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} weaponType 非法：${item.weaponType}`);
  }
  if (item.grade !== undefined && item.grade !== null && !GRADES.has(item.grade)) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} grade 非法：${item.grade}`);
  }
  const affixes = item.affixes;
  if (affixes !== undefined) {
    if (!Array.isArray(affixes) || affixes.length > 8) {
      throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} 词条非法`);
    }
    affixes.forEach(a => {
      if (typeof a === 'string') {
        if (a.length > 32) {
          throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} 词条非法`);
        }
        return;
      }
      if (!a || typeof a !== 'object' || Array.isArray(a)) {
        throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} 词条非法`);
      }
      if (typeof a.key !== 'string' || !AFFIX_KEYS.has(a.key)) {
        throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} 词条 key 非法：${a.key}`);
      }
      if (typeof a.value !== 'number' || !Number.isFinite(a.value) || a.value < 0 || a.value > 1e6) {
        throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} 词条 value 非法：${a.value}`);
      }
    });
  }
  const refineLevel = item.refineLevel;
  if (refineLevel !== undefined && (!Number.isInteger(refineLevel) || refineLevel < 0 || refineLevel > 15)) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} 淬炼等级非法`);
  }
  return item;
}

/**
 * 存档权威校验：校验结构 / 等级 / 五维 / 经济 / 掉落结果 / 宠物翅膀坐骑 / 构筑，并重算战力。
 * 返回 { data, power, level, forgeLayer, totalKills, rebirth, gold } 或抛出带 code 的错误。
 */
export function validateSaveData(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw saveError('ERR_SAVE_FORMAT', '存档必须是对象');
  }
  let json;
  try {
    json = JSON.stringify(raw);
  } catch {
    throw saveError('ERR_SAVE_FORMAT', '存档无法序列化');
  }
  if (!json || json.length > 512 * 1024) {
    throw saveError('ERR_SAVE_TOO_LARGE', '存档超过 512KB');
  }

  const level = requireInt(raw.level, 'ERR_SAVE_LEVEL_INVALID', LEVEL_START, LEVEL_CAP, 1);
  const classId = raw.classId;
  const cfg = CLASS_BASE[classId];
  if (!cfg) throw saveError('ERR_SAVE_CLASS_INVALID', `职业非法：${classId}`);

  const rebirth = requireInt(raw.rebirth, 'ERR_SAVE_VALUE_INVALID', 0, REBIRTH_STAGES.length, 0);
  const rebirthPoints = REBIRTH_STAGES
    .filter(s => s.rebirth <= rebirth)
    .reduce((sum, s) => sum + s.points, 0);
  const bonusRaw = (raw.rebirthAttrBonus && typeof raw.rebirthAttrBonus === 'object') ? raw.rebirthAttrBonus : {};
  const rebirthAttrBonus = {};
  let bonusSum = 0;
  ATTR_KEYS.forEach(k => {
    const v = requireInt(bonusRaw[k], 'ERR_SAVE_ATTR_INVALID', 0, rebirthPoints, 0);
    rebirthAttrBonus[k] = v;
    bonusSum += v;
  });
  if (bonusSum > rebirthPoints) {
    throw saveError('ERR_SAVE_ATTR_INVALID', `转生属性点分配 ${bonusSum} 超过上限 ${rebirthPoints}`);
  }
  const rebirthPointsTotal = requireInt(
    raw.rebirthPointsTotal, 'ERR_SAVE_VALUE_INVALID', 0, rebirthPoints, rebirthPoints
  );

  const attrs = raw.attrs;
  if (!attrs || typeof attrs !== 'object' || Array.isArray(attrs)) {
    throw saveError('ERR_SAVE_ATTR_INVALID', '五维数据缺失');
  }
  const growth = cfg.growth;
  const cleanAttrs = {};
  ATTR_KEYS.forEach(k => {
    const expected = cfg.attrs[k] + growth[k] * (level - 1) + rebirthAttrBonus[k];
    const v = Number(attrs[k]);
    if (!Number.isFinite(v) || v < 0 || v > expected + Math.max(10, expected * 0.05)) {
      throw saveError('ERR_SAVE_ATTR_INVALID', `五维 ${k}=${attrs[k]} 超出等级 ${level} 的合理上限`);
    }
    cleanAttrs[k] = v;
  });

  const expectedHp = cfg.hp + growth.hp * (level - 1);
  const expectedQi = cfg.qi + growth.qi * (level - 1);
  const baseMaxHp = requireInt(raw.baseMaxHp, 'ERR_SAVE_ATTR_INVALID', 1, Math.round(expectedHp + Math.max(50, expectedHp * 0.05)), Math.round(expectedHp));
  const baseMaxQi = requireInt(raw.baseMaxQi, 'ERR_SAVE_ATTR_INVALID', 1, Math.round(expectedQi + Math.max(50, expectedQi * 0.05)), Math.round(expectedQi));

  const forgeLayer = requireInt(raw.forgeLayer, 'ERR_SAVE_VALUE_INVALID', 1, 30, 1);
  const totalKills = requireInt(raw.totalKills, 'ERR_SAVE_VALUE_INVALID', 0, 1e8, 0);
  const gold = requireInt(raw.gold, 'ERR_SAVE_VALUE_INVALID', 0, ECON_LIMITS.gold, 0);
  const jade = requireInt(raw.jade, 'ERR_SAVE_VALUE_INVALID', 0, ECON_LIMITS.jade, 0);
  const econ = {};
  Object.keys(ECON_LIMITS).forEach(key => {
    if (key === 'gold' || key === 'jade') return;
    econ[key] = requireInt(raw[key], 'ERR_SAVE_VALUE_INVALID', 0, ECON_LIMITS[key], 0);
  });

  if (raw.equipment !== undefined && (!Array.isArray(raw.equipment) || raw.equipment.length > MAX_EQUIPMENT)) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `装备数量超出上限（${MAX_EQUIPMENT}）`);
  }
  if (raw.inventory !== undefined && (!Array.isArray(raw.inventory) || raw.inventory.length > MAX_INVENTORY)) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `背包数量超出上限（${MAX_INVENTORY}）`);
  }
  const equipment = Array.isArray(raw.equipment) ? raw.equipment : [];
  const inventory = Array.isArray(raw.inventory) ? raw.inventory : [];
  equipment.forEach((it, i) => {
    validateItem(it, i);
    if (it.equipped !== true) {
      throw saveError('ERR_SAVE_ITEM_INVALID', `装备 #${i} 必须是已穿戴状态`);
    }
  });
  inventory.forEach((it, i) => validateItem(it, i));
  const slots = equipment.map(e => e.slot);
  if (new Set(slots).size !== slots.length) {
    throw saveError('ERR_SAVE_ITEM_INVALID', '同一部位存在多件已穿戴装备');
  }

  const ownedPets = Array.isArray(raw.ownedPets) ? raw.ownedPets : [];
  ownedPets.forEach(id => {
    if (!PET_IDS.has(id)) throw saveError('ERR_SAVE_VALUE_INVALID', `宠物非法：${id}`);
  });
  const petId = raw.petId || null;
  if (petId && (!PET_IDS.has(petId) || !ownedPets.includes(petId))) {
    throw saveError('ERR_SAVE_VALUE_INVALID', `出战宠物非法：${petId}`);
  }
  const ownedMounts = Array.isArray(raw.ownedMounts) ? raw.ownedMounts : [];
  ownedMounts.forEach(id => {
    if (!MOUNT_IDS.has(id)) throw saveError('ERR_SAVE_VALUE_INVALID', `坐骑非法：${id}`);
  });
  const mountId = raw.mountId || null;
  if (mountId && (!MOUNT_IDS.has(mountId) || !ownedMounts.includes(mountId))) {
    throw saveError('ERR_SAVE_VALUE_INVALID', `出战坐骑非法：${mountId}`);
  }
  const wingTier = requireInt(raw.wingTier, 'ERR_SAVE_VALUE_INVALID', 0, 4, 0);
  const wingBlessing = requireInt(raw.wingBlessing, 'ERR_SAVE_VALUE_INVALID', 0, 100, 0);

  const consumables = {};
  if (raw.consumables !== undefined) {
    if (!raw.consumables || typeof raw.consumables !== 'object' || Array.isArray(raw.consumables)) {
      throw saveError('ERR_SAVE_VALUE_INVALID', '消耗品数据非法');
    }
    Object.entries(raw.consumables).forEach(([id, n]) => {
      if (!CONSUMABLE_IDS.has(id)) throw saveError('ERR_SAVE_VALUE_INVALID', `消耗品非法：${id}`);
      consumables[id] = requireInt(n, 'ERR_SAVE_VALUE_INVALID', 0, 9999, 0);
    });
  }

  const buildPatch = {};
  Object.entries(BUILD_FIELD_CAPS).forEach(([field, cap]) => {
    buildPatch[field] = requireNum(raw[field], 'ERR_SAVE_VALUE_INVALID', 0, cap, 0);
  });
  const constructionChoices = Array.isArray(raw.constructionChoices) ? raw.constructionChoices : [];
  constructionChoices.forEach(id => {
    if (!CONSTRUCTION_IDS.has(id)) throw saveError('ERR_SAVE_VALUE_INVALID', `构筑项非法：${id}`);
  });
  if (constructionChoices.length > CONSTRUCTION_CHOICES.length) {
    throw saveError('ERR_SAVE_VALUE_INVALID', '构筑选择数量超出上限');
  }

  const normalized = {
    ...raw,
    level,
    classId,
    attrs: cleanAttrs,
    baseMaxHp,
    baseMaxQi,
    rebirth,
    rebirthAttrBonus,
    rebirthPointsTotal,
    equipment,
    inventory,
    ownedPets,
    petId,
    ownedMounts,
    mountId,
    wingTier,
    wingBlessing,
    consumables,
    constructionChoices,
    ...buildPatch,
  };
  const stats = computeStats(normalized);
  const computedPower = computePower(stats);
  const reportedPower = raw.power === undefined || raw.power === null ? computedPower : Number(raw.power);
  if (!Number.isFinite(reportedPower) || reportedPower < 0 || !Number.isInteger(reportedPower)) {
    throw saveError('ERR_SAVE_POWER_INVALID', '战力必须是非负整数');
  }
  const tolerance = Math.max(100, computedPower * 0.02);
  if (reportedPower > computedPower + tolerance) {
    throw saveError('ERR_SAVE_POWER_MISMATCH', `上报战力 ${reportedPower} 超过按等级/属性重算的上限 ${computedPower}`);
  }

  return {
    data: {
      ...normalized,
      forgeLayer,
      totalKills,
      gold,
      jade,
      ...econ,
      power: computedPower,
    },
    power: computedPower,
    level,
    forgeLayer,
    totalKills,
    rebirth,
    gold,
  };
}

export function hasCharacter(userId) {
  return !!savesRepo.findByUserId(userId);
}

/** v2：由服务端 PlayerState 直接落库（无客户端输入，因此无需校验） */
export function persistPlayerState(userId, playerState, { mapId = null, x = null, y = null, version = 1 } = {}) {
  const data = playerState.toSaveData();
  savesRepo.savePlayerRow({
    userId,
    saveData: data,
    power: playerState.data.power || 0,
    level: playerState.data.level || 1,
    forgeLayer: playerState.data.forgeLayer || 1,
    totalKills: playerState.data.totalKills || 0,
    rebirth: playerState.data.rebirth || 0,
    gold: playerState.data.gold || 0,
    version,
    mapId,
    posX: x,
    posY: y,
  });
  return { at: Date.now(), version };
}
