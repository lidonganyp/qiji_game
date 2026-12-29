import { randomUUID } from 'node:crypto';
import { E_POOL } from '@qiji/shared/config/data.js';
import { CombatSystem } from '@qiji/shared/domain/combat/CombatSystem.js';
import { REALTIME } from '@qiji/shared/config/constants.js';

const combat = new CombatSystem();

/** 从装备池按品质随机取一件，生成实例（含唯一 id） */
export function createItemOfQuality(quality) {
  const pool = E_POOL.filter(e => e.quality === quality);
  const base = pool[Math.floor(Math.random() * pool.length)] || E_POOL[0];
  return {
    id: `it_${randomUUID()}`,
    name: base.name,
    slot: base.slot,
    quality: base.quality,
    basePower: base.basePower,
    power: base.basePower,
    icon: base.icon,
    affixes: [...(base.affixes || [])],
    tier: base.tier,
    setName: base.setName || null,
    refineLevel: 0,
    equipped: false,
    level: 1,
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
