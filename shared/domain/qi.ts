import type { QiState, QiSkillCost } from "../types/qi.types.js";

export function createQiState(maxQi: number, qiRegenPerSec: number): QiState {
  return {
    currentQi: maxQi,
    maxQi,
    qiRegenPerSec,
    qiRegenBonus: 0,
    qiEfficiency: 1.0,
  };
}

export const DEFAULT_SKILL_QI_COSTS: QiSkillCost[] = [
  { skillId: "sword_duanyue", baseQiCost: 15, qiCostPerLevel: 2 },
  { skillId: "sword_soulpierce", baseQiCost: 40, qiCostPerLevel: 5 },
  { skillId: "sword_thunder", baseQiCost: 25, qiCostPerLevel: 3 },
  { skillId: "sword_wargod", baseQiCost: 100, qiCostPerLevel: 0 },
  { skillId: "mage_fireball", baseQiCost: 12, qiCostPerLevel: 2 },
  { skillId: "mage_iceshield", baseQiCost: 35, qiCostPerLevel: 4 },
  { skillId: "mage_meteor", baseQiCost: 50, qiCostPerLevel: 6 },
  { skillId: "mage_doomstar", baseQiCost: 120, qiCostPerLevel: 0 },
  { skillId: "archer_multishot", baseQiCost: 10, qiCostPerLevel: 1 },
  { skillId: "archer_icearrow", baseQiCost: 30, qiCostPerLevel: 3 },
  { skillId: "archer_starshot", baseQiCost: 20, qiCostPerLevel: 2 },
  { skillId: "archer_featherstorm", baseQiCost: 110, qiCostPerLevel: 0 },
  { skillId: "hybrid_dualform", baseQiCost: 60, qiCostPerLevel: 0 },
  { skillId: "hybrid_flameblade", baseQiCost: 25, qiCostPerLevel: 3 },
  { skillId: "hybrid_thunderfield", baseQiCost: 45, qiCostPerLevel: 5 },
  { skillId: "hybrid_unity", baseQiCost: 150, qiCostPerLevel: 0 },
];

export function getSkillQiCost(skillId: string, skillLevel: number): number {
  const costDef = DEFAULT_SKILL_QI_COSTS.find((c) => c.skillId === skillId);
  if (!costDef) return 0;
  return Math.floor(costDef.baseQiCost + costDef.qiCostPerLevel * (skillLevel - 1));
}

export function canAffordQi(state: QiState, cost: number): boolean {
  const effectiveCost = Math.ceil(cost / state.qiEfficiency);
  return state.currentQi >= effectiveCost;
}

export function consumeQi(state: QiState, cost: number): QiState {
  const effectiveCost = Math.ceil(cost / state.qiEfficiency);
  if (state.currentQi < effectiveCost) return state;

  return {
    ...state,
    currentQi: Math.max(0, state.currentQi - effectiveCost),
  };
}

export function regenQi(state: QiState, elapsedSec: number): QiState {
  if (!Number.isFinite(elapsedSec) || elapsedSec <= 0) {
    return state;
  }

  const totalRegen = (state.qiRegenPerSec + state.qiRegenBonus) * elapsedSec;
  const newQi = Math.min(state.maxQi, state.currentQi + totalRegen);

  return {
    ...state,
    currentQi: Math.floor(newQi),
  };
}

export function getQiPercentage(state: QiState): number {
  if (state.maxQi <= 0) return 0;
  return state.currentQi / state.maxQi;
}
