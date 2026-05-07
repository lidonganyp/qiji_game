import type { ApiRequestMeta } from "./api.types.js";

export type ElementType =
  | "fire"
  | "ice"
  | "thunder"
  | "wind"
  | "dark"
  | "light"
  | "poison"
  | "blood";

export interface ElementDefinition {
  elementType: ElementType;
  name: string;
  strongAgainst: ElementType[];
  weakAgainst: ElementType[];
  baseDamageMod: number;
  descriptionKey: string;
}

export interface ElementState {
  activeElement: ElementType;
  elementLevel: Record<ElementType, number>;
  elementExp: Record<ElementType, number>;
}

export interface ElementInfoRequest {
  meta: ApiRequestMeta;
}

export interface ElementInfoResponse {
  state: ElementState;
  definitions: ElementDefinition[];
}

export interface ElementSwitchRequest {
  meta: ApiRequestMeta;
  targetElement: ElementType;
}

export interface ElementSwitchResponse {
  previousElement: ElementType;
  newElement: ElementType;
}

export interface ElementDamageCalc {
  attackerElement: ElementType;
  defenderElement: ElementType;
  baseDamage: number;
  elementLevel: number;
}
