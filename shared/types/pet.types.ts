export type PetQuality = "blue" | "purple" | "orange" | "gold";

export interface PetDefinition {
  petId: string;
  name: string;
  quality: PetQuality;
  chopAtkBonus: number;
  damageReduction: number;
  chopEfficiency: number;
  qiRegenBonus: number;
  comboLimitBonus: number;
  dropQualityMinBonus: number;
  atkBonus: number;
  critRateBonus: number;
  allAttrBonus: number;
  rareDropBonus: number;
  maxLevel: number;
}

export interface PetInstance {
  petId: string;
  level: number;
  isActive: boolean;
}

export interface PetState {
  pets: PetInstance[];
  activePetId: string | null;
}

export interface PetListRequest {
  meta: import("./api.types.js").ApiRequestMeta;
}

export interface PetListResponse {
  state: PetState;
  availablePets: PetDefinition[];
}

export interface PetActivateRequest {
  meta: import("./api.types.js").ApiRequestMeta;
  petId: string;
}

export interface PetActivateResponse {
  state: PetState;
}

export interface PetUpgradeRequest {
  meta: import("./api.types.js").ApiRequestMeta;
  petId: string;
}

export interface PetUpgradeResponse {
  state: PetState;
  newLevel: number;
  cost: { fragments: number; beastPill: number; lingshi: number; xiwei: number };
}
