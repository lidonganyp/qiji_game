import type {
  ElementType,
  ElementDefinition,
  ElementState,
  ElementDamageCalc,
} from "../types/element.types.js";

export const ELEMENT_DEFINITIONS: ElementDefinition[] = [
  {
    elementType: "fire",
    name: "火",
    strongAgainst: ["ice", "wind", "poison"],
    weakAgainst: ["thunder", "dark", "blood"],
    baseDamageMod: 1.0,
    descriptionKey: "element.fire",
  },
  {
    elementType: "ice",
    name: "冰",
    strongAgainst: ["fire", "thunder", "blood"],
    weakAgainst: ["dark", "wind", "poison"],
    baseDamageMod: 1.0,
    descriptionKey: "element.ice",
  },
  {
    elementType: "thunder",
    name: "雷",
    strongAgainst: ["fire", "dark", "poison"],
    weakAgainst: ["ice", "wind", "light"],
    baseDamageMod: 1.0,
    descriptionKey: "element.thunder",
  },
  {
    elementType: "wind",
    name: "风",
    strongAgainst: ["thunder", "dark", "light"],
    weakAgainst: ["fire", "poison", "blood"],
    baseDamageMod: 1.0,
    descriptionKey: "element.wind",
  },
  {
    elementType: "dark",
    name: "暗",
    strongAgainst: ["ice", "light", "blood"],
    weakAgainst: ["thunder", "wind", "poison"],
    baseDamageMod: 1.0,
    descriptionKey: "element.dark",
  },
  {
    elementType: "light",
    name: "光",
    strongAgainst: ["thunder", "dark", "blood"],
    weakAgainst: ["wind", "ice", "poison"],
    baseDamageMod: 1.0,
    descriptionKey: "element.light",
  },
  {
    elementType: "poison",
    name: "毒",
    strongAgainst: ["ice", "wind", "dark", "light"],
    weakAgainst: ["fire", "thunder", "blood"],
    baseDamageMod: 1.0,
    descriptionKey: "element.poison",
  },
  {
    elementType: "blood",
    name: "血",
    strongAgainst: ["fire", "wind", "poison"],
    weakAgainst: ["ice", "dark", "light"],
    baseDamageMod: 1.0,
    descriptionKey: "element.blood",
  },
];

export function createElementState(): ElementState {
  const elementLevel: Record<ElementType, number> = {
    fire: 1,
    ice: 1,
    thunder: 1,
    wind: 1,
    dark: 1,
    light: 1,
    poison: 1,
    blood: 1,
  };
  const elementExp: Record<ElementType, number> = {
    fire: 0,
    ice: 0,
    thunder: 0,
    wind: 0,
    dark: 0,
    light: 0,
    poison: 0,
    blood: 0,
  };
  return { activeElement: "fire", elementLevel, elementExp };
}

export function getElementDef(elementType: ElementType): ElementDefinition {
  return ELEMENT_DEFINITIONS.find((e) => e.elementType === elementType) ?? ELEMENT_DEFINITIONS[0];
}

export function calcElementDamage(calc: ElementDamageCalc): {
  multiplier: number;
  isStrong: boolean;
  isWeak: boolean;
} {
  const def = getElementDef(calc.attackerElement);
  const isStrong = def.strongAgainst.includes(calc.defenderElement);
  const isWeak = def.weakAgainst.includes(calc.defenderElement);

  const levelBonus = 1 + (calc.elementLevel - 1) * 0.05;
  let multiplier = def.baseDamageMod * levelBonus;

  if (isStrong) multiplier *= 1.5;
  if (isWeak) multiplier *= 0.5;

  return { multiplier, isStrong, isWeak };
}

export function getExpForNextLevel(currentLevel: number): number {
  return Math.floor(100 * Math.pow(1.5, currentLevel - 1));
}

export function addElementExp(
  state: ElementState,
  elementType: ElementType,
  exp: number,
): ElementState {
  const newExp = { ...state.elementExp };
  const newLevel = { ...state.elementLevel };

  newExp[elementType] = (newExp[elementType] ?? 0) + exp;

  let required = getExpForNextLevel(newLevel[elementType] ?? 1);
  while ((newExp[elementType] ?? 0) >= required) {
    newExp[elementType] = (newExp[elementType] ?? 0) - required;
    newLevel[elementType] = (newLevel[elementType] ?? 1) + 1;
    required = getExpForNextLevel(newLevel[elementType] ?? 1);
  }

  return { ...state, elementExp: newExp, elementLevel: newLevel };
}
