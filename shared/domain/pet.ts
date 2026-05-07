import type { PetDefinition, PetInstance, PetQuality, PetState } from "../types/pet.types.js";
export type { PetDefinition, PetInstance, PetQuality, PetState };

export const PET_DEFINITIONS: PetDefinition[] = [
  {
    petId: "pet_black_crystal",
    name: "黑晶魔灵",
    quality: "blue",
    chopAtkBonus: 0.05,
    damageReduction: 0,
    chopEfficiency: 0,
    qiRegenBonus: 0,
    comboLimitBonus: 0,
    dropQualityMinBonus: 0,
    atkBonus: 0,
    critRateBonus: 0,
    allAttrBonus: 0,
    rareDropBonus: 0,
    maxLevel: 5,
  },
  {
    petId: "pet_holy_wing",
    name: "圣翼之灵",
    quality: "blue",
    chopAtkBonus: 0,
    damageReduction: 0.05,
    chopEfficiency: 0,
    qiRegenBonus: 0,
    comboLimitBonus: 0,
    dropQualityMinBonus: 0,
    atkBonus: 0,
    critRateBonus: 0,
    allAttrBonus: 0,
    rareDropBonus: 0,
    maxLevel: 5,
  },
  {
    petId: "pet_thunder_horn",
    name: "雷角兽",
    quality: "purple",
    chopAtkBonus: 0,
    damageReduction: 0,
    chopEfficiency: 0.05,
    qiRegenBonus: 0.1,
    comboLimitBonus: 0,
    dropQualityMinBonus: 0,
    atkBonus: 0,
    critRateBonus: 0,
    allAttrBonus: 0,
    rareDropBonus: 0,
    maxLevel: 5,
  },
  {
    petId: "pet_frost_dragon",
    name: "极寒龙魂",
    quality: "purple",
    chopAtkBonus: 0,
    damageReduction: 0,
    chopEfficiency: 0,
    qiRegenBonus: 0,
    comboLimitBonus: 0,
    dropQualityMinBonus: 0,
    atkBonus: 0,
    critRateBonus: 0,
    allAttrBonus: 0,
    rareDropBonus: 0,
    maxLevel: 5,
  },
  {
    petId: "pet_shadow_soul",
    name: "暗影之魂",
    quality: "orange",
    chopAtkBonus: 0,
    damageReduction: 0,
    chopEfficiency: 0,
    qiRegenBonus: 0,
    comboLimitBonus: 5,
    dropQualityMinBonus: 1,
    atkBonus: 0,
    critRateBonus: 0,
    allAttrBonus: 0,
    rareDropBonus: 0,
    maxLevel: 5,
  },
  {
    petId: "pet_flame_war",
    name: "烈焰战灵",
    quality: "orange",
    chopAtkBonus: 0,
    damageReduction: 0,
    chopEfficiency: 0,
    qiRegenBonus: 0,
    comboLimitBonus: 0,
    dropQualityMinBonus: 0,
    atkBonus: 0.12,
    critRateBonus: 0.05,
    allAttrBonus: 0,
    rareDropBonus: 0,
    maxLevel: 5,
  },
  {
    petId: "pet_chaos_demon",
    name: "混沌魔灵",
    quality: "gold",
    chopAtkBonus: 0,
    damageReduction: 0,
    chopEfficiency: 0,
    qiRegenBonus: 0,
    comboLimitBonus: 0,
    dropQualityMinBonus: 0,
    atkBonus: 0,
    critRateBonus: 0,
    allAttrBonus: 0.1,
    rareDropBonus: 0.15,
    maxLevel: 5,
  },
];

const UPGRADE_COSTS = [
  { fragments: 5, beastPill: 2, lingshi: 800, xiwei: 0 },
  { fragments: 10, beastPill: 5, lingshi: 2000, xiwei: 0 },
  { fragments: 20, beastPill: 10, lingshi: 5000, xiwei: 50 },
  { fragments: 40, beastPill: 20, lingshi: 10000, xiwei: 100 },
];

export function createPetState(): PetState {
  return { pets: [], activePetId: null };
}

export function getPetDefinition(petId: string): PetDefinition | undefined {
  return PET_DEFINITIONS.find((p) => p.petId === petId);
}

export function addPet(state: PetState, petId: string): PetState {
  if (state.pets.some((p) => p.petId === petId)) return state;
  return {
    ...state,
    pets: [...state.pets, { petId, level: 1, isActive: false }],
  };
}

export function activatePet(state: PetState, petId: string): PetState {
  if (!state.pets.some((p) => p.petId === petId)) return state;

  const updatedPets = state.pets.map((p) => ({
    ...p,
    isActive: p.petId === petId,
  }));

  return { ...state, pets: updatedPets, activePetId: petId };
}

export function deactivatePet(state: PetState): PetState {
  const updatedPets = state.pets.map((p) => ({ ...p, isActive: false }));
  return { ...state, pets: updatedPets, activePetId: null };
}

export function getUpgradeCost(
  petId: string,
  currentLevel: number,
): { fragments: number; beastPill: number; lingshi: number; xiwei: number } | null {
  const def = getPetDefinition(petId);
  if (!def) return null;
  if (currentLevel >= def.maxLevel) return null;
  const idx = currentLevel - 1;
  if (idx < 0 || idx >= UPGRADE_COSTS.length) return null;
  return UPGRADE_COSTS[idx];
}

export function upgradePet(
  state: PetState,
  petId: string,
): {
  state: PetState;
  newLevel: number;
  cost: { fragments: number; beastPill: number; lingshi: number; xiwei: number };
} | null {
  const petIdx = state.pets.findIndex((p) => p.petId === petId);
  if (petIdx === -1) return null;

  const pet = state.pets[petIdx];
  const cost = getUpgradeCost(petId, pet.level);
  if (!cost) return null;

  const newPets = [...state.pets];
  newPets[petIdx] = { ...pet, level: pet.level + 1 };

  return { state: { ...state, pets: newPets }, newLevel: pet.level + 1, cost };
}

export function getActivePetBonuses(state: PetState): {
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
} {
  const zero = {
    chopAtkBonus: 0,
    damageReduction: 0,
    chopEfficiency: 0,
    qiRegenBonus: 0,
    comboLimitBonus: 0,
    dropQualityMinBonus: 0,
    atkBonus: 0,
    critRateBonus: 0,
    allAttrBonus: 0,
    rareDropBonus: 0,
  };
  if (!state.activePetId) return zero;

  const pet = state.pets.find((p) => p.petId === state.activePetId && p.isActive);
  if (!pet) return zero;

  const def = getPetDefinition(pet.petId);
  if (!def) return zero;

  const levelMultiplier = 1 + (pet.level - 1) * 0.2;

  return {
    chopAtkBonus: def.chopAtkBonus * levelMultiplier,
    damageReduction: def.damageReduction * levelMultiplier,
    chopEfficiency: def.chopEfficiency * levelMultiplier,
    qiRegenBonus: def.qiRegenBonus * levelMultiplier,
    comboLimitBonus: def.comboLimitBonus,
    dropQualityMinBonus: def.dropQualityMinBonus,
    atkBonus: def.atkBonus * levelMultiplier,
    critRateBonus: def.critRateBonus * levelMultiplier,
    allAttrBonus: def.allAttrBonus * levelMultiplier,
    rareDropBonus: def.rareDropBonus * levelMultiplier,
  };
}
