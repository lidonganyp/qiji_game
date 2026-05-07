import type {
  WingDefinition,
  WingQuality,
  WingStage,
  WingState,
  WingUpgradeResult,
  WingUpgradeRule,
} from "../types/wing.types.js";
export type {
  WingDefinition,
  WingQuality,
  WingStage,
  WingState,
  WingUpgradeResult,
  WingUpgradeRule,
};

export const WING_DEFINITIONS: WingDefinition[] = [
  {
    wingId: "wing_sword_1",
    name: "玄铁之翼",
    stage: 1,
    quality: "blue",
    classReq: "sword",
    damageReduction: 0.05,
    damageBonus: 0.03,
    chopEfficiency: 0.03,
    critRate: 0,
    hpBonus: 500,
  },
  {
    wingId: "wing_sword_2",
    name: "龙鳞翼",
    stage: 2,
    quality: "purple",
    classReq: "sword",
    damageReduction: 0.1,
    damageBonus: 0.06,
    chopEfficiency: 0.05,
    critRate: 0.03,
    hpBonus: 1200,
  },
  {
    wingId: "wing_sword_3",
    name: "龙魂圣翼",
    stage: 3,
    quality: "orange",
    classReq: "sword",
    damageReduction: 0.15,
    damageBonus: 0.1,
    chopEfficiency: 0.08,
    critRate: 0.05,
    hpBonus: 2500,
  },
  {
    wingId: "wing_sword_4",
    name: "不灭战翼",
    stage: 4,
    quality: "orange_plus",
    classReq: "sword",
    damageReduction: 0.22,
    damageBonus: 0.15,
    chopEfficiency: 0.12,
    critRate: 0.08,
    hpBonus: 5000,
  },
  {
    wingId: "wing_mage_1",
    name: "灵风之翼",
    stage: 1,
    quality: "blue",
    classReq: "mage",
    damageReduction: 0.05,
    damageBonus: 0.03,
    chopEfficiency: 0.03,
    critRate: 0,
    hpBonus: 500,
  },
  {
    wingId: "wing_mage_2",
    name: "暗晶翼",
    stage: 2,
    quality: "purple",
    classReq: "mage",
    damageReduction: 0.1,
    damageBonus: 0.06,
    chopEfficiency: 0.05,
    critRate: 0.03,
    hpBonus: 1200,
  },
  {
    wingId: "wing_mage_3",
    name: "混沌魔翼",
    stage: 3,
    quality: "orange",
    classReq: "mage",
    damageReduction: 0.15,
    damageBonus: 0.1,
    chopEfficiency: 0.08,
    critRate: 0.05,
    hpBonus: 2500,
  },
  {
    wingId: "wing_mage_4",
    name: "深渊魔翼",
    stage: 4,
    quality: "orange_plus",
    classReq: "mage",
    damageReduction: 0.22,
    damageBonus: 0.15,
    chopEfficiency: 0.12,
    critRate: 0.08,
    hpBonus: 5000,
  },
  {
    wingId: "wing_archer_1",
    name: "灵巧之翼",
    stage: 1,
    quality: "blue",
    classReq: "archer",
    damageReduction: 0.05,
    damageBonus: 0.03,
    chopEfficiency: 0.03,
    critRate: 0,
    hpBonus: 500,
  },
  {
    wingId: "wing_archer_2",
    name: "风之翼",
    stage: 2,
    quality: "purple",
    classReq: "archer",
    damageReduction: 0.1,
    damageBonus: 0.06,
    chopEfficiency: 0.05,
    critRate: 0.03,
    hpBonus: 1200,
  },
  {
    wingId: "wing_archer_3",
    name: "箭灵圣翼",
    stage: 3,
    quality: "orange",
    classReq: "archer",
    damageReduction: 0.15,
    damageBonus: 0.1,
    chopEfficiency: 0.08,
    critRate: 0.05,
    hpBonus: 2500,
  },
  {
    wingId: "wing_archer_4",
    name: "苍穹之翼",
    stage: 4,
    quality: "orange_plus",
    classReq: "archer",
    damageReduction: 0.22,
    damageBonus: 0.15,
    chopEfficiency: 0.12,
    critRate: 0.08,
    hpBonus: 5000,
  },
  {
    wingId: "wing_hybrid_1",
    name: "双相轻翼",
    stage: 1,
    quality: "blue",
    classReq: "hybrid",
    damageReduction: 0.05,
    damageBonus: 0.03,
    chopEfficiency: 0.03,
    critRate: 0,
    hpBonus: 500,
  },
  {
    wingId: "wing_hybrid_2",
    name: "混元翼",
    stage: 2,
    quality: "purple",
    classReq: "hybrid",
    damageReduction: 0.1,
    damageBonus: 0.06,
    chopEfficiency: 0.05,
    critRate: 0.03,
    hpBonus: 1200,
  },
  {
    wingId: "wing_hybrid_3",
    name: "双生之翼",
    stage: 3,
    quality: "orange",
    classReq: "hybrid",
    damageReduction: 0.15,
    damageBonus: 0.1,
    chopEfficiency: 0.08,
    critRate: 0.05,
    hpBonus: 2500,
  },
  {
    wingId: "wing_hybrid_4",
    name: "混沌双生翼",
    stage: 4,
    quality: "orange_plus",
    classReq: "hybrid",
    damageReduction: 0.22,
    damageBonus: 0.15,
    chopEfficiency: 0.12,
    critRate: 0.08,
    hpBonus: 5000,
  },
];

export const WING_UPGRADE_RULES: WingUpgradeRule[] = [
  { fromStage: 1, toStage: 2, featherCost: 50, goldCost: 50000, successRate: 1.0, blessPerFail: 0 },
  {
    fromStage: 2,
    toStage: 3,
    featherCost: 120,
    goldCost: 150000,
    successRate: 0.8,
    blessPerFail: 0,
  },
  {
    fromStage: 3,
    toStage: 4,
    featherCost: 300,
    goldCost: 500000,
    successRate: 0.5,
    blessPerFail: 20,
  },
];

export function createWingState(): WingState {
  return { wingId: null, stage: 1, blessValue: 0, equipped: false };
}

export function getWingDefinition(wingId: string): WingDefinition | undefined {
  return WING_DEFINITIONS.find((w) => w.wingId === wingId);
}

export function getWingsForClass(classReq: string): WingDefinition[] {
  return WING_DEFINITIONS.filter((w) => w.classReq === classReq);
}

export function getUpgradeRule(fromStage: WingStage): WingUpgradeRule | undefined {
  return WING_UPGRADE_RULES.find((r) => r.fromStage === fromStage);
}

export function attemptWingUpgrade(
  state: WingState,
  currentWingId: string,
  seed: number,
): WingUpgradeResult {
  if (state.wingId !== currentWingId) {
    return {
      success: false,
      newStage: state.stage,
      newBlessValue: state.blessValue,
      featherConsumed: 0,
      goldConsumed: 0,
    };
  }

  const rule = getUpgradeRule(state.stage);
  if (!rule) {
    return {
      success: false,
      newStage: state.stage,
      newBlessValue: state.blessValue,
      featherConsumed: 0,
      goldConsumed: 0,
    };
  }

  if (state.blessValue >= 100) {
    const nextStage = rule.toStage;
    const _nextWing = WING_DEFINITIONS.find(
      (w) => w.classReq === getWingDefinition(currentWingId)?.classReq && w.stage === nextStage,
    );
    return {
      success: true,
      newStage: nextStage,
      newBlessValue: 0,
      featherConsumed: rule.featherCost,
      goldConsumed: rule.goldCost,
    };
  }

  const roll = seed % 100;
  const threshold = Math.floor(rule.successRate * 100);

  if (roll < threshold) {
    const nextStage = rule.toStage;
    return {
      success: true,
      newStage: nextStage,
      newBlessValue: 0,
      featherConsumed: rule.featherCost,
      goldConsumed: rule.goldCost,
    };
  }

  return {
    success: false,
    newStage: state.stage,
    newBlessValue: state.blessValue + rule.blessPerFail,
    featherConsumed: rule.featherCost,
    goldConsumed: rule.goldCost,
  };
}

export function equipWing(state: WingState, wingId: string): WingState {
  const def = getWingDefinition(wingId);
  if (!def) return state;

  return {
    wingId,
    stage: def.stage,
    blessValue: state.blessValue,
    equipped: true,
  };
}

export function unequipWing(state: WingState): WingState {
  if (!state.wingId) return state;
  return { ...state, equipped: false };
}

export function getActiveWingBonuses(state: WingState): {
  damageReduction: number;
  damageBonus: number;
  chopEfficiency: number;
  critRate: number;
  hpBonus: number;
} {
  if (!state.wingId || !state.equipped) {
    return { damageReduction: 0, damageBonus: 0, chopEfficiency: 0, critRate: 0, hpBonus: 0 };
  }

  const def = getWingDefinition(state.wingId);
  if (!def) {
    return { damageReduction: 0, damageBonus: 0, chopEfficiency: 0, critRate: 0, hpBonus: 0 };
  }

  return {
    damageReduction: def.damageReduction,
    damageBonus: def.damageBonus,
    chopEfficiency: def.chopEfficiency,
    critRate: def.critRate,
    hpBonus: def.hpBonus,
  };
}
