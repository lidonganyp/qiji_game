import { deterministicUnit } from "./random.js";
import type { RebirthDefinition, RebirthState } from "../types/rebirth.types.js";

export function createRebirthState(): RebirthState {
  return {
    rebirthLevel: 0,
    totalAttrBonus: 0,
    comboLimit: 10,
    expMultiplier: 1.0,
    unlockedMaps: ["M01"],
  };
}

export function canRebirth(
  state: RebirthState,
  definition: RebirthDefinition,
  playerLevel: number,
  hasEquipRequirement: boolean,
): { can: boolean; missing: string[] } {
  const missing: string[] = [];

  if (state.rebirthLevel + 1 !== definition.rebirthLevel) {
    missing.push("invalid_rebirth_level");
  }

  if (playerLevel < definition.levelRequirement) {
    missing.push(`level_requirement: need ${definition.levelRequirement}, have ${playerLevel}`);
  }

  if (!hasEquipRequirement) {
    missing.push(`equip_requirement: ${definition.equipRequirement}`);
  }

  return { can: missing.length === 0, missing };
}

export function attemptRebirth(
  state: RebirthState,
  definition: RebirthDefinition,
  useProtectionCharm: boolean,
  seed: string,
): { success: boolean; newState: RebirthState } {
  const effectiveRate = useProtectionCharm ? 1.0 : definition.successRate;
  const success = deterministicUnit(seed) < effectiveRate;

  if (!success) {
    return { success: false, newState: state };
  }

  const newState: RebirthState = {
    rebirthLevel: definition.rebirthLevel,
    totalAttrBonus: state.totalAttrBonus + definition.attrBonus,
    comboLimit: definition.comboLimit,
    expMultiplier: definition.expMultiplier,
    unlockedMaps: [...new Set([...state.unlockedMaps, ...definition.unlockMaps])],
  };

  return { success: true, newState };
}

export function getComboLimit(
  rebirthState: RebirthState,
  vipComboLimit: number,
  petComboBonus: number,
  eventComboBonus: number,
): number {
  const base = Math.max(rebirthState.comboLimit, vipComboLimit);
  const total = base + petComboBonus + eventComboBonus;
  return Math.min(100, total);
}
