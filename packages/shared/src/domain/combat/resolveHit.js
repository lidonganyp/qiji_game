/**
 * 实时单次攻击伤害（v2 口径，docs/architecture-v2.md §7.3）。
 * 复用既有常量：COMBAT.PLAYER_DMG_VAR / MONSTER_DMG_VAR / CRIT_DMG_MULT / ELEMENT_*，不新造数值体系。
 * 客户端只播表现，数值一律以服务端返回的 amount 为准。
 */
import { COMBAT } from '../../config/constants.js';
import { ELEMENTS } from '../../config/data.js';

export function elementMultiplier(attackerElement, targetElement) {
  const p = ELEMENTS[attackerElement];
  if (!p) return 1;
  if (p.strong === targetElement) return COMBAT.ELEMENT_STRONG_MULT;
  if (p.weak === targetElement) return COMBAT.ELEMENT_WEAK_MULT;
  return 1;
}

function pickVariance(range) {
  const [lo, hi] = Array.isArray(range) ? range : COMBAT.PLAYER_DMG_VAR;
  return lo + Math.random() * (hi - lo);
}

/**
 * damage = max(1, round(atk × rand(var) × elementMult × (1 - min(dmgReduce,0.8)) × (crit ? critDmgMult : 1)))
 * @param {{atk:number, critRate?:number, critDmgMult?:number, dmgReduce?:number,
 *   element?:string, targetElement?:string}} p
 */
export function resolveHit(p) {
  const critRate = Math.min(1, Math.max(0, Number(p.critRate) || 0));
  const crit = Math.random() < critRate;
  const critDmgMult = Number(p.critDmgMult) || COMBAT.CRIT_DMG_MULT;
  const dmgReduce = Math.min(0.8, Math.max(0, Number(p.dmgReduce) || 0));
  const elementMult = elementMultiplier(p.element, p.targetElement);
  const variance = pickVariance(COMBAT.PLAYER_DMG_VAR);
  const raw = (Number(p.atk) || 0) * variance * elementMult * (1 - dmgReduce) * (crit ? critDmgMult : 1);
  return { amount: Math.max(1, Math.round(raw)), crit, elementMult };
}

/** 怪物打玩家：反向同一公式，使用 MONSTER_DMG_VAR */
export function resolveMonsterHit(p) {
  const crit = Math.random() < Math.min(1, Math.max(0, Number(p.critRate) || 0));
  const critDmgMult = Number(p.critDmgMult) || COMBAT.CRIT_DMG_MULT;
  const dmgReduce = Math.min(0.8, Math.max(0, Number(p.dmgReduce) || 0));
  const elementMult = elementMultiplier(p.element, p.targetElement);
  const variance = pickVariance(COMBAT.MONSTER_DMG_VAR);
  const raw = (Number(p.atk) || 0) * variance * elementMult * (1 - dmgReduce) * (crit ? critDmgMult : 1);
  return { amount: Math.max(1, Math.round(raw)), crit, elementMult };
}
