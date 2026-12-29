import { E_POOL } from '@qiji/shared/config/data.js';

/** 仅测试/验收用的装备构造器：服务端暂无淬炼玩法，不提供用户可见入口 */
export function makeDebugItem(baseId, {
  refineLevel = 0,
  excellent = false,
  equipped = true,
  id = null,
  excellentAffixes = null,
} = {}) {
  const base = E_POOL.find(e => e.baseId === baseId);
  if (!base) return null;
  const exAffixes = excellent
    ? (excellentAffixes || [{ key: 'critStrike', value: 12 }, { key: 'armorPen', value: 18 }])
    : [];
  return {
    id: id || `dbg_${baseId}_${refineLevel}_${excellent ? 'x' : 'n'}`,
    baseId: base.baseId,
    name: base.name,
    slot: base.slot,
    quality: base.quality,
    basePower: base.basePower,
    power: base.basePower,
    icon: base.icon,
    affixes: [...(base.affixes || []), ...exAffixes],
    tier: base.tier,
    setId: base.setId || null,
    setName: base.setName || null,
    grade: excellent ? 'excellent' : 'normal',
    refineLevel,
    equipped,
    level: 1,
    ...(base.weaponType ? { weaponType: base.weaponType } : {}),
  };
}

export function buildDebugTestEquipment({ refineLevel = 9 } = {}) {
  return [
    makeDebugItem('wpn_steel_guard_greatsword', {
      id: 'dbg_test_weapon',
      refineLevel,
      excellent: true,
    }),
    makeDebugItem('arm_steel_guard_armor', {
      id: 'dbg_test_armor',
      refineLevel: Math.max(0, refineLevel - 1),
      excellent: false,
    }),
    makeDebugItem('hlm_steel_guard_helm', {
      id: 'dbg_test_helm',
      refineLevel: 0,
      excellent: false,
      equipped: false,
    }),
  ].filter(Boolean);
}
