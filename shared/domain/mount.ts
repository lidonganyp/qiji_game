import type { MountDefinition, MountInstance, MountState } from "../types/mount.types.js";
export type { MountDefinition, MountInstance, MountState };

export const MOUNT_DEFINITIONS: MountDefinition[] = [
  {
    mountId: "mount_unicorn",
    name: "独角兽",
    quality: "blue",
    offlineBonus: 0.05,
    extraDungeonCount: 0,
    offlineDropBonus: 0,
    chopEfficiency: 0,
    qiCostReduction: 0,
    critDmgBonus: 0,
    comboBufferBonus: 0,
    allAttrBonus: 0,
    chopEfficiencyHigh: 0,
    maxLevel: 5,
  },
  {
    mountId: "mount_ghost_horse",
    name: "鬼马",
    quality: "purple",
    offlineBonus: 0,
    extraDungeonCount: 1,
    offlineDropBonus: 0.05,
    chopEfficiency: 0,
    qiCostReduction: 0,
    critDmgBonus: 0,
    comboBufferBonus: 0,
    allAttrBonus: 0,
    chopEfficiencyHigh: 0,
    maxLevel: 5,
  },
  {
    mountId: "mount_fire_kirin",
    name: "玄火麒麟",
    quality: "orange",
    offlineBonus: 0,
    extraDungeonCount: 0,
    offlineDropBonus: 0,
    chopEfficiency: 0.08,
    qiCostReduction: 0.1,
    critDmgBonus: 0,
    comboBufferBonus: 0,
    allAttrBonus: 0,
    chopEfficiencyHigh: 0,
    maxLevel: 5,
  },
  {
    mountId: "mount_dark_wolf",
    name: "幽冥战狼",
    quality: "orange",
    offlineBonus: 0,
    extraDungeonCount: 0,
    offlineDropBonus: 0,
    chopEfficiency: 0,
    qiCostReduction: 0,
    critDmgBonus: 0.2,
    comboBufferBonus: 1,
    allAttrBonus: 0,
    chopEfficiencyHigh: 0,
    maxLevel: 5,
  },
  {
    mountId: "mount_thunder_kirin",
    name: "天雷麒麟",
    quality: "gold",
    offlineBonus: 0,
    extraDungeonCount: 0,
    offlineDropBonus: 0,
    chopEfficiency: 0,
    qiCostReduction: 0,
    critDmgBonus: 0,
    comboBufferBonus: 0,
    allAttrBonus: 0.05,
    chopEfficiencyHigh: 0.12,
    maxLevel: 5,
  },
];

const UPGRADE_COSTS = [
  { fragments: 5, beastPill: 2, lingshi: 800, xiwei: 0 },
  { fragments: 10, beastPill: 5, lingshi: 2000, xiwei: 0 },
  { fragments: 20, beastPill: 10, lingshi: 5000, xiwei: 50 },
  { fragments: 40, beastPill: 20, lingshi: 10000, xiwei: 100 },
];

export function createMountState(): MountState {
  return { mounts: [], activeMountId: null };
}

export function getMountDefinition(mountId: string): MountDefinition | undefined {
  return MOUNT_DEFINITIONS.find((m) => m.mountId === mountId);
}

export function addMount(state: MountState, mountId: string): MountState {
  if (state.mounts.some((m) => m.mountId === mountId)) return state;
  return {
    ...state,
    mounts: [...state.mounts, { mountId, level: 1, isActive: false }],
  };
}

export function activateMount(state: MountState, mountId: string): MountState {
  if (!state.mounts.some((m) => m.mountId === mountId)) return state;

  const updatedMounts = state.mounts.map((m) => ({
    ...m,
    isActive: m.mountId === mountId,
  }));

  return { ...state, mounts: updatedMounts, activeMountId: mountId };
}

export function deactivateMount(state: MountState): MountState {
  const updatedMounts = state.mounts.map((m) => ({ ...m, isActive: false }));
  return { ...state, mounts: updatedMounts, activeMountId: null };
}

export function getUpgradeCost(
  mountId: string,
  currentLevel: number,
): { fragments: number; beastPill: number; lingshi: number; xiwei: number } | null {
  const def = getMountDefinition(mountId);
  if (!def) return null;
  if (currentLevel >= def.maxLevel) return null;
  const idx = currentLevel - 1;
  if (idx < 0 || idx >= UPGRADE_COSTS.length) return null;
  return UPGRADE_COSTS[idx];
}

export function upgradeMount(
  state: MountState,
  mountId: string,
): {
  state: MountState;
  newLevel: number;
  cost: { fragments: number; beastPill: number; lingshi: number; xiwei: number };
} | null {
  const mountIdx = state.mounts.findIndex((m) => m.mountId === mountId);
  if (mountIdx === -1) return null;

  const mount = state.mounts[mountIdx];
  const cost = getUpgradeCost(mountId, mount.level);
  if (!cost) return null;

  const newMounts = [...state.mounts];
  newMounts[mountIdx] = { ...mount, level: mount.level + 1 };

  return { state: { ...state, mounts: newMounts }, newLevel: mount.level + 1, cost };
}

export function getActiveMountBonuses(state: MountState): {
  offlineBonus: number;
  extraDungeonCount: number;
  offlineDropBonus: number;
  chopEfficiency: number;
  qiCostReduction: number;
  critDmgBonus: number;
  comboBufferBonus: number;
  allAttrBonus: number;
  chopEfficiencyHigh: number;
} {
  const zero = {
    offlineBonus: 0,
    extraDungeonCount: 0,
    offlineDropBonus: 0,
    chopEfficiency: 0,
    qiCostReduction: 0,
    critDmgBonus: 0,
    comboBufferBonus: 0,
    allAttrBonus: 0,
    chopEfficiencyHigh: 0,
  };
  if (!state.activeMountId) return zero;

  const mount = state.mounts.find((m) => m.mountId === state.activeMountId && m.isActive);
  if (!mount) return zero;

  const def = getMountDefinition(mount.mountId);
  if (!def) return zero;

  const levelMultiplier = 1 + (mount.level - 1) * 0.2;

  return {
    offlineBonus: def.offlineBonus * levelMultiplier,
    extraDungeonCount: def.extraDungeonCount,
    offlineDropBonus: def.offlineDropBonus * levelMultiplier,
    chopEfficiency: def.chopEfficiency * levelMultiplier,
    qiCostReduction: def.qiCostReduction * levelMultiplier,
    critDmgBonus: def.critDmgBonus * levelMultiplier,
    comboBufferBonus: def.comboBufferBonus,
    allAttrBonus: def.allAttrBonus * levelMultiplier,
    chopEfficiencyHigh: def.chopEfficiencyHigh * levelMultiplier,
  };
}
