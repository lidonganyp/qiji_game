import type {
  EquipmentSchool,
  SchoolDefinition,
  SchoolBonus,
  EquipmentSchoolState,
} from "../types/school.types.js";

export const SCHOOL_DEFINITIONS: SchoolDefinition[] = [
  {
    schoolId: "berserker",
    name: "狂战士",
    primaryTag: "rage",
    secondaryTags: ["fury", "bloodlust", "onslaught"],
    twoSetBonus: { effects: { damageMultiplier: 0.08 }, descriptionKey: "school.berserker.2set" },
    fourSetBonus: {
      effects: { damageMultiplier: 0.15, attackSpeedMod: 0.1 },
      descriptionKey: "school.berserker.4set",
    },
    sixSetBonus: {
      effects: { damageMultiplier: 0.25, critRateMod: 0.1, lifestealMod: 0.05 },
      descriptionKey: "school.berserker.6set",
    },
    descriptionKey: "school.berserker.desc",
  },
  {
    schoolId: "guardian",
    name: "守护者",
    primaryTag: "shield",
    secondaryTags: ["fortress", "bulwark", "aegis"],
    twoSetBonus: { effects: { damageReduction: 0.05 }, descriptionKey: "school.guardian.2set" },
    fourSetBonus: {
      effects: { damageReduction: 0.12, hpMod: 0.1 },
      descriptionKey: "school.guardian.4set",
    },
    sixSetBonus: {
      effects: { damageReduction: 0.2, hpMod: 0.2, shieldMultiplier: 0.15 },
      descriptionKey: "school.guardian.6set",
    },
    descriptionKey: "school.guardian.desc",
  },
  {
    schoolId: "shadow",
    name: "暗影刺客",
    primaryTag: "stealth",
    secondaryTags: ["assassinate", "poison", "vanish"],
    twoSetBonus: { effects: { critRateMod: 0.05 }, descriptionKey: "school.shadow.2set" },
    fourSetBonus: {
      effects: { critRateMod: 0.12, damageMultiplier: 0.1 },
      descriptionKey: "school.shadow.4set",
    },
    sixSetBonus: {
      effects: { critRateMod: 0.2, damageMultiplier: 0.2, extraDropCount: 0.1 },
      descriptionKey: "school.shadow.6set",
    },
    descriptionKey: "school.shadow.desc",
  },
  {
    schoolId: "sage",
    name: "贤者",
    primaryTag: "wisdom",
    secondaryTags: ["meditation", "insight", "harmony"],
    twoSetBonus: { effects: { qiMod: 0.1 }, descriptionKey: "school.sage.2set" },
    fourSetBonus: { effects: { qiMod: 0.2, qiRegenMod: 0.15 }, descriptionKey: "school.sage.4set" },
    sixSetBonus: {
      effects: { qiMod: 0.35, qiRegenMod: 0.25, expMod: 0.15 },
      descriptionKey: "school.sage.6set",
    },
    descriptionKey: "school.sage.desc",
  },
  {
    schoolId: "dragon",
    name: "龙裔",
    primaryTag: "dragonfire",
    secondaryTags: ["scale", "roar", "flight"],
    twoSetBonus: { effects: { elementDamageMod: 0.08 }, descriptionKey: "school.dragon.2set" },
    fourSetBonus: {
      effects: { elementDamageMod: 0.18, damageMultiplier: 0.08 },
      descriptionKey: "school.dragon.4set",
    },
    sixSetBonus: {
      effects: { elementDamageMod: 0.3, damageMultiplier: 0.15, dropQualityWeight: 0.1 },
      descriptionKey: "school.dragon.6set",
    },
    descriptionKey: "school.dragon.desc",
  },
  {
    schoolId: "phoenix",
    name: "凤凰涅槃",
    primaryTag: "rebirth",
    secondaryTags: ["flame", "renewal", "ascend"],
    twoSetBonus: { effects: { hpMod: 0.08 }, descriptionKey: "school.phoenix.2set" },
    fourSetBonus: {
      effects: { hpMod: 0.18, damageReduction: 0.08 },
      descriptionKey: "school.phoenix.4set",
    },
    sixSetBonus: {
      effects: { hpMod: 0.3, reviveChance: 0.3, reviveHpPercent: 0.3 },
      descriptionKey: "school.phoenix.6set",
    },
    descriptionKey: "school.phoenix.desc",
  },
  {
    schoolId: "titan",
    name: "泰坦之力",
    primaryTag: "might",
    secondaryTags: ["earthshaker", "colossus", "unyielding"],
    twoSetBonus: { effects: { strengthMod: 0.08 }, descriptionKey: "school.titan.2set" },
    fourSetBonus: {
      effects: { strengthMod: 0.18, staminaMod: 0.1 },
      descriptionKey: "school.titan.4set",
    },
    sixSetBonus: {
      effects: { strengthMod: 0.3, staminaMod: 0.2, damageMultiplier: 0.1 },
      descriptionKey: "school.titan.6set",
    },
    descriptionKey: "school.titan.desc",
  },
  {
    schoolId: "void",
    name: "虚空行者",
    primaryTag: "void",
    secondaryTags: ["rift", "null", "oblivion"],
    twoSetBonus: { effects: { goldMod: 0.1 }, descriptionKey: "school.void.2set" },
    fourSetBonus: {
      effects: { goldMod: 0.2, extraDropCount: 0.08 },
      descriptionKey: "school.void.4set",
    },
    sixSetBonus: {
      effects: { goldMod: 0.35, extraDropCount: 0.15, dropQualityWeight: 0.15 },
      descriptionKey: "school.void.6set",
    },
    descriptionKey: "school.void.desc",
  },
];

export function createSchoolState(): EquipmentSchoolState {
  return {
    equippedSchools: {},
    activeBonuses: [],
  };
}

export function getSchoolDef(schoolId: EquipmentSchool): SchoolDefinition | undefined {
  return SCHOOL_DEFINITIONS.find((s) => s.schoolId === schoolId);
}

export function calcSchoolCounts(
  equipmentSchools: { equipmentId: string; schools: EquipmentSchool[] }[],
): Partial<Record<EquipmentSchool, number>> {
  const counts: Partial<Record<EquipmentSchool, number>> = {};

  for (const equip of equipmentSchools) {
    for (const school of equip.schools) {
      counts[school] = (counts[school] ?? 0) + 1;
    }
  }

  return counts;
}

export function getActiveBonuses(
  schoolCounts: Partial<Record<EquipmentSchool, number>>,
): SchoolBonus[] {
  const bonuses: SchoolBonus[] = [];

  for (const [schoolId, count] of Object.entries(schoolCounts)) {
    const def = getSchoolDef(schoolId as EquipmentSchool);
    if (!def || count === undefined) continue;

    if (count >= 6) {
      bonuses.push(def.sixSetBonus);
      bonuses.push(def.fourSetBonus);
      bonuses.push(def.twoSetBonus);
    } else if (count >= 4) {
      bonuses.push(def.fourSetBonus);
      bonuses.push(def.twoSetBonus);
    } else if (count >= 2) {
      bonuses.push(def.twoSetBonus);
    }
  }

  return bonuses;
}

export function mergeSchoolBonuses(bonuses: SchoolBonus[]): Record<string, number> {
  const merged: Record<string, number> = {};

  for (const bonus of bonuses) {
    for (const [key, value] of Object.entries(bonus.effects)) {
      merged[key] = (merged[key] ?? 0) + value;
    }
  }

  return merged;
}
