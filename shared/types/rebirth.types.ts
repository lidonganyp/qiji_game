import type { ApiRequestMeta } from "./api.types.js";

export interface RebirthDefinition {
  rebirthLevel: number;
  name: string;
  levelRequirement: number;
  equipRequirement: string;
  pillCost: number;
  attrBonus: number;
  comboLimit: number;
  unlockMaps: string[];
  successRate: number;
  expMultiplier: number;
}

export interface RebirthState {
  rebirthLevel: number;
  totalAttrBonus: number;
  comboLimit: number;
  expMultiplier: number;
  unlockedMaps: string[];
}

export interface RebirthInfoRequest {
  meta: ApiRequestMeta;
}

export interface RebirthInfoResponse {
  current: RebirthState;
  nextRebirth: RebirthDefinition | null;
  canRebirth: boolean;
  missingRequirements: string[];
}

export interface RebirthAttemptRequest {
  meta: ApiRequestMeta;
  useProtectionCharm: boolean;
}

export interface RebirthAttemptResponse {
  success: boolean;
  previousLevel: number;
  newLevel: number;
  attrBonusGained: number;
  newComboLimit: number;
  unlockedMaps: string[];
  newExpMultiplier: number;
}
