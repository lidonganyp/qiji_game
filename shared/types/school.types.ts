import type { ApiRequestMeta } from "./api.types.js";

export type EquipmentSchool =
  | "berserker"
  | "guardian"
  | "shadow"
  | "sage"
  | "dragon"
  | "phoenix"
  | "titan"
  | "void";

export interface SchoolDefinition {
  schoolId: EquipmentSchool;
  name: string;
  primaryTag: string;
  secondaryTags: string[];
  twoSetBonus: SchoolBonus;
  fourSetBonus: SchoolBonus;
  sixSetBonus: SchoolBonus;
  descriptionKey: string;
}

export interface SchoolBonus {
  effects: Record<string, number>;
  descriptionKey: string;
}

export interface EquipmentSchoolState {
  equippedSchools: Partial<Record<EquipmentSchool, number>>;
  activeBonuses: SchoolBonus[];
}

export interface SchoolInfoRequest {
  meta: ApiRequestMeta;
}

export interface SchoolInfoResponse {
  state: EquipmentSchoolState;
  definitions: SchoolDefinition[];
}

export interface SchoolActivateRequest {
  meta: ApiRequestMeta;
  equipmentIds: string[];
}

export interface SchoolActivateResponse {
  previousSchools: Partial<Record<EquipmentSchool, number>>;
  newSchools: Partial<Record<EquipmentSchool, number>>;
  activeBonuses: SchoolBonus[];
}
