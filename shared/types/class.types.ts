import type { ApiRequestMeta } from "./api.types.js";

export type MainAttr = "strength" | "intelligence" | "agility" | "stamina" | "spirit" | "all";

export interface ClassDefinition {
  classId: string;
  name: string;
  mainAttr: MainAttr;
  attackType: "physical" | "magical" | "hybrid";
  baseAttrs: PlayerAttrs;
  growthAttrs: PlayerAttrs;
  skillIds: string[];
  descriptionKey: string;
}

export interface PlayerAttrs {
  strength: number;
  intelligence: number;
  agility: number;
  stamina: number;
  spirit: number;
  hp: number;
  qi: number;
}

export interface PlayerClass {
  classId: string;
  level: number;
  rebirth: number;
  attrs: PlayerAttrs;
  bonusAttrPoints: number;
}

export interface ClassInfoRequest {
  meta: ApiRequestMeta;
}

export interface ClassInfoResponse {
  playerClass: PlayerClass;
  availableClasses: ClassDefinition[];
}

export interface ClassSwitchRequest {
  meta: ApiRequestMeta;
  targetClassId: string;
}

export interface ClassSwitchResponse {
  previousClassId: string;
  newClass: PlayerClass;
}
