export type MountQuality = "blue" | "purple" | "orange" | "gold";

export interface MountDefinition {
  mountId: string;
  name: string;
  quality: MountQuality;
  offlineBonus: number;
  extraDungeonCount: number;
  offlineDropBonus: number;
  chopEfficiency: number;
  qiCostReduction: number;
  critDmgBonus: number;
  comboBufferBonus: number;
  allAttrBonus: number;
  chopEfficiencyHigh: number;
  maxLevel: number;
}

export interface MountInstance {
  mountId: string;
  level: number;
  isActive: boolean;
}

export interface MountState {
  mounts: MountInstance[];
  activeMountId: string | null;
}

export interface MountListRequest {
  meta: import("./api.types.js").ApiRequestMeta;
}

export interface MountListResponse {
  state: MountState;
  availableMounts: MountDefinition[];
}

export interface MountActivateRequest {
  meta: import("./api.types.js").ApiRequestMeta;
  mountId: string;
}

export interface MountActivateResponse {
  state: MountState;
}

export interface MountUpgradeRequest {
  meta: import("./api.types.js").ApiRequestMeta;
  mountId: string;
}

export interface MountUpgradeResponse {
  state: MountState;
  newLevel: number;
  cost: { fragments: number; beastPill: number; lingshi: number; xiwei: number };
}
