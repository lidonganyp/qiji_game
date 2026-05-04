export type WingStage = 1 | 2 | 3 | 4;

export type WingQuality = "blue" | "purple" | "orange" | "orange_plus";

export interface WingDefinition {
  wingId: string;
  name: string;
  stage: WingStage;
  quality: WingQuality;
  classReq: string;
  damageReduction: number;
  damageBonus: number;
  chopEfficiency: number;
  critRate: number;
  hpBonus: number;
}

export interface WingUpgradeRule {
  fromStage: WingStage;
  toStage: WingStage;
  featherCost: number;
  goldCost: number;
  successRate: number;
  blessPerFail: number;
}

export interface WingState {
  wingId: string | null;
  stage: WingStage;
  blessValue: number;
  equipped: boolean;
}

export interface WingUpgradeResult {
  success: boolean;
  newStage: WingStage;
  newBlessValue: number;
  featherConsumed: number;
  goldConsumed: number;
}

export interface WingListRequest {
  meta: import("./api.types.js").ApiRequestMeta;
}

export interface WingListResponse {
  state: WingState;
  availableWings: WingDefinition[];
}

export interface WingUpgradeRequest {
  meta: import("./api.types.js").ApiRequestMeta;
  targetWingId: string;
}

export interface WingUpgradeResponse {
  result: WingUpgradeResult;
  state: WingState;
}

export interface WingEquipRequest {
  meta: import("./api.types.js").ApiRequestMeta;
  wingId: string;
}

export interface WingEquipResponse {
  state: WingState;
}
