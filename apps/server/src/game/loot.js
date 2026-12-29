import { randomUUID } from 'node:crypto';
import { E_POOL, EXCELLENT_AFFIX_POOL } from '@qiji/shared/config/data.js';
import { CombatSystem } from '@qiji/shared/domain/combat/CombatSystem.js';
import { REALTIME, EXCELLENT } from '@qiji/shared/config/constants.js';

const combat = new CombatSystem();

/**
 * 按品质掷卓越判定并生成结构化卓越词条。
 * 概率与条数来自 constants.EXCELLENT（当前仅紫/橙开放）。
 */
export function rollExcellentAffixes(quality, rng = Math.random) {
  const rate = EXCELLENT.DROP_RATES[quality] || 0;
  if (rate <= 0 || rng() >= rate) return [];
  const range = EXCELLENT.AFFIX_COUNT[quality] || [1, 1];
  const count = range[0] + Math.floor(rng() * (range[1] - range[0] + 1));
  const pool = [...EXCELLENT_AFFIX_POOL];
  const picked = [];
  for (let i = 0; i < count && pool.length > 0; i++) {
    const def = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    const value = def.min + Math.floor(rng() * (def.max - def.min + 1));
    picked.push({ key: def.key, value });
  }
  return picked;
}

/** 从装备池按品质随机取一件，生成实例（含唯一 id / baseId / grade / 词条） */
export function createItemOfQuality(quality, { rng = Math.random } = {}) {
  const pool = E_POOL.filter(e => e.quality === quality);
  const base = pool[Math.floor(rng() * pool.length)] || E_POOL[0];
  const excellentAffixes = rollExcellentAffixes(base.quality, rng);
  return {
    id: `it_${randomUUID()}`,
    baseId: base.baseId,
    name: base.name,
    slot: base.slot,
    quality: base.quality,
    basePower: base.basePower,
    power: base.basePower,
    icon: base.icon,
    affixes: [...(base.affixes || []), ...excellentAffixes],
    tier: base.tier,
    setId: base.setId || null,
    setName: base.setName || null,
    grade: excellentAffixes.length > 0 ? 'excellent' : 'normal',
    refineLevel: 0,
    equipped: false,
    level: 1,
    ...(base.weaponType ? { weaponType: base.weaponType } : {}),
  };
}

/**
 * 掉落判定：复用 CombatSystem.calculateLootChance（含紫 50 / 橙 200 保底）。
 * 切片追加"连续 5 次未掉落必掉"的体验保底（验收标准 §8.2-5：10 次击杀内至少 1 件）。
 */
export function rollDrop(stateData) {
  const pity = stateData.pityPurple || 0;
  const result = combat.calculateLootChance(stateData.forgeLayer || 1, 0, false, pity);
  stateData.pityPurple = result.newPityCount;
  const killsSinceDrop = (stateData.killsSinceDrop || 0) + 1;
  if (!result.shouldDrop && killsSinceDrop < 5) {
    stateData.killsSinceDrop = killsSinceDrop;
    return null;
  }
  stateData.killsSinceDrop = 0;
  return createItemOfQuality(result.shouldDrop ? result.quality : 'green');
}

export function createGroundItem({ item, x, y, ownerId }) {
  const now = Date.now();
  return {
    id: `loot_${randomUUID()}`,
    item,
    x,
    y,
    ownerId,
    protectUntil: now + REALTIME.LOOT_PROTECT_MS,
    expireAt: now + REALTIME.LOOT_LIFETIME_MS,
  };
}

export function lootWire(groundItem) {
  return {
    id: groundItem.id,
    item: groundItem.item,
    x: Math.round(groundItem.x),
    y: Math.round(groundItem.y),
    ownerId: groundItem.ownerId,
    protectUntil: groundItem.protectUntil,
    expireAt: groundItem.expireAt,
  };
}
