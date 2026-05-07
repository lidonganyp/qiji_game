import type { VipLevelDefinition, VipState } from "../types/vip.types.js";
export type { VipLevelDefinition, VipState };

export const VIP_LEVELS: VipLevelDefinition[] = [
  {
    vipLevel: 0,
    totalRecharge: 0,
    comboLimit: 10,
    backpackBonus: 0,
    extraDungeonCount: 0,
    stallSlots: 3,
    tradeSlots: 3,
    dailyRefineStones: 0,
    expBonus: 0,
  },
  {
    vipLevel: 1,
    totalRecharge: 1,
    comboLimit: 10,
    backpackBonus: 10,
    extraDungeonCount: 0,
    stallSlots: 3,
    tradeSlots: 3,
    dailyRefineStones: 0,
    expBonus: 0,
  },
  {
    vipLevel: 2,
    totalRecharge: 6,
    comboLimit: 20,
    backpackBonus: 20,
    extraDungeonCount: 0,
    stallSlots: 4,
    tradeSlots: 4,
    dailyRefineStones: 0,
    expBonus: 0,
  },
  {
    vipLevel: 3,
    totalRecharge: 30,
    comboLimit: 20,
    backpackBonus: 30,
    extraDungeonCount: 0,
    stallSlots: 5,
    tradeSlots: 5,
    dailyRefineStones: 0,
    expBonus: 0,
  },
  {
    vipLevel: 4,
    totalRecharge: 100,
    comboLimit: 20,
    backpackBonus: 40,
    extraDungeonCount: 1,
    stallSlots: 6,
    tradeSlots: 6,
    dailyRefineStones: 5,
    expBonus: 0.05,
  },
  {
    vipLevel: 5,
    totalRecharge: 300,
    comboLimit: 20,
    backpackBonus: 50,
    extraDungeonCount: 1,
    stallSlots: 7,
    tradeSlots: 7,
    dailyRefineStones: 10,
    expBonus: 0.1,
  },
  {
    vipLevel: 6,
    totalRecharge: 800,
    comboLimit: 25,
    backpackBonus: 60,
    extraDungeonCount: 2,
    stallSlots: 8,
    tradeSlots: 8,
    dailyRefineStones: 15,
    expBonus: 0.15,
  },
  {
    vipLevel: 7,
    totalRecharge: 2000,
    comboLimit: 25,
    backpackBonus: 80,
    extraDungeonCount: 2,
    stallSlots: 9,
    tradeSlots: 9,
    dailyRefineStones: 20,
    expBonus: 0.2,
  },
  {
    vipLevel: 8,
    totalRecharge: 5000,
    comboLimit: 30,
    backpackBonus: 100,
    extraDungeonCount: 3,
    stallSlots: 10,
    tradeSlots: 10,
    dailyRefineStones: 30,
    expBonus: 0.25,
  },
  {
    vipLevel: 9,
    totalRecharge: 10000,
    comboLimit: 35,
    backpackBonus: 150,
    extraDungeonCount: 5,
    stallSlots: 15,
    tradeSlots: 15,
    dailyRefineStones: 50,
    expBonus: 0.3,
  },
];

export function createVipState(): VipState {
  return {
    vipLevel: 0,
    totalRecharged: 0,
    monthlyCardExpiry: 0,
    lifetimeCard: false,
    dailyRefineClaimed: false,
  };
}

function getVipLevelDefinition(level: number): VipLevelDefinition | undefined {
  return VIP_LEVELS.find((v) => v.vipLevel === level);
}

export function calculateVipLevel(totalRecharged: number): number {
  let level = 0;
  for (const def of VIP_LEVELS) {
    if (totalRecharged >= def.totalRecharge) {
      level = def.vipLevel;
    }
  }
  return level;
}

export function addRecharge(
  state: VipState,
  amount: number,
): { state: VipState; vipLevelChanged: boolean; newVipLevel: number } {
  const newTotal = state.totalRecharged + amount;
  const newLevel = calculateVipLevel(newTotal);
  const changed = newLevel > state.vipLevel;

  return {
    state: { ...state, totalRecharged: newTotal, vipLevel: newLevel },
    vipLevelChanged: changed,
    newVipLevel: newLevel,
  };
}

export function getComboLimit(state: VipState): number {
  const def = getVipLevelDefinition(state.vipLevel);
  return def?.comboLimit ?? 10;
}

export function getBackpackBonus(state: VipState): number {
  const def = getVipLevelDefinition(state.vipLevel);
  return def?.backpackBonus ?? 0;
}

export function getExtraDungeonCount(state: VipState): number {
  const def = getVipLevelDefinition(state.vipLevel);
  return def?.extraDungeonCount ?? 0;
}

export function getDailyRefineStones(state: VipState): number {
  const def = getVipLevelDefinition(state.vipLevel);
  return def?.dailyRefineStones ?? 0;
}

export function getExpBonus(state: VipState): number {
  const def = getVipLevelDefinition(state.vipLevel);
  return def?.expBonus ?? 0;
}

export function claimDailyRefineStones(state: VipState): {
  state: VipState;
  rewards: { itemId: string; amount: number }[];
} {
  if (state.dailyRefineClaimed) return { state, rewards: [] };

  const count = getDailyRefineStones(state);
  if (count <= 0) return { state, rewards: [] };

  return {
    state: { ...state, dailyRefineClaimed: true },
    rewards: [{ itemId: "item_refine_stone", amount: count }],
  };
}

export function resetDailyClaims(state: VipState): VipState {
  return { ...state, dailyRefineClaimed: false };
}

export function activateMonthlyCard(state: VipState, nowMs: number): VipState {
  const expiry = state.monthlyCardExpiry > nowMs ? state.monthlyCardExpiry : nowMs;
  return { ...state, monthlyCardExpiry: expiry + 30 * 24 * 60 * 60 * 1000 };
}

export function isMonthlyCardActive(state: VipState, nowMs: number): boolean {
  return state.monthlyCardExpiry > nowMs;
}

export function activateLifetimeCard(state: VipState): VipState {
  return { ...state, lifetimeCard: true };
}
