import type { ClassDefinition, PlayerAttrs, PlayerClass } from "../types/class.types.js";

export function createPlayerClass(classDef: ClassDefinition, level: number): PlayerClass {
  const attrs = calculateAttrs(classDef, level, 0);
  return {
    classId: classDef.classId,
    level,
    rebirth: 0,
    attrs,
    bonusAttrPoints: 0
  };
}

export function calculateAttrs(
  classDef: ClassDefinition,
  level: number,
  rebirthBonus: number
): PlayerAttrs {
  const safeLevel = Math.max(1, level);
  const base = classDef.baseAttrs;
  const growth = classDef.growthAttrs;

  return {
    strength: base.strength + growth.strength * (safeLevel - 1) + rebirthBonus * 0.2,
    intelligence: base.intelligence + growth.intelligence * (safeLevel - 1) + rebirthBonus * 0.2,
    agility: base.agility + growth.agility * (safeLevel - 1) + rebirthBonus * 0.2,
    stamina: base.stamina + growth.stamina * (safeLevel - 1) + rebirthBonus * 0.2,
    spirit: base.spirit + growth.spirit * (safeLevel - 1) + rebirthBonus * 0.2,
    hp: base.hp + growth.hp * (safeLevel - 1) + rebirthBonus * 20,
    qi: base.qi + growth.qi * (safeLevel - 1) + rebirthBonus * 10
  };
}

export function getAttrPerPoint(classDef: ClassDefinition): Record<string, number> {
  return {
    strength: 4.5,
    intelligence: 4.5,
    agility: 0.3,
    stamina: 20,
    spirit: 10
  };
}

export function getLevelUpAttrPoints(classDef: ClassDefinition): number {
  return classDef.mainAttr === "all" ? 7 : 5;
}

export function calculateBattleScore(attrs: PlayerAttrs, classDef: ClassDefinition): number {
  const atk = classDef.attackType === "magical"
    ? attrs.intelligence * 4.5
    : classDef.attackType === "hybrid"
      ? (attrs.strength + attrs.intelligence) * 2.25
      : attrs.strength * 4.5;

  const def = attrs.stamina * 1;
  const hp = attrs.hp;

  return Math.floor(atk * 2 + def * 1.5 + hp * 0.5);
}
