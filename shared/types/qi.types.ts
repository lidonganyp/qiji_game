import type { ApiRequestMeta } from "./api.types.js";

export interface QiState {
  currentQi: number;
  maxQi: number;
  qiRegenPerSec: number;
  qiRegenBonus: number;
  qiEfficiency: number;
}

export interface QiSkillCost {
  skillId: string;
  baseQiCost: number;
  qiCostPerLevel: number;
}

export interface QiInfoRequest {
  meta: ApiRequestMeta;
}

export interface QiInfoResponse {
  state: QiState;
  skillCosts: QiSkillCost[];
}

export interface QiConsumeRequest {
  meta: ApiRequestMeta;
  skillId: string;
  skillLevel: number;
}

export interface QiConsumeResponse {
  success: boolean;
  qiBefore: number;
  qiAfter: number;
  actualCost: number;
}

export interface QiRegenRequest {
  meta: ApiRequestMeta;
  elapsedSec: number;
}

export interface QiRegenResponse {
  qiBefore: number;
  qiAfter: number;
  regenAmount: number;
}
