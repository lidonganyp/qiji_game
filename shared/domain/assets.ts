import type {
  AssetLedgerEntry,
  AssetStack,
  EquipmentInstance,
  EquipmentQuality,
  EquipmentSlot,
  GrantRewardsInput,
  GrantRewardsResult,
  InventorySummary,
  PlayerAssetState,
} from "../types/asset.types.js";
import type { ForgeReward } from "../types/forge.types.js";

export const EQUIPMENT_SLOTS: EquipmentSlot[] = [
  "main_weapon",
  "off_weapon",
  "helmet",
  "armor",
  "leggings",
  "gloves",
  "boots",
  "necklace",
  "ring_left",
  "ring_right",
];

export const MVP_INVENTORY_CAPACITY = 40;

export function createPlayerAssetState(roleId: string): PlayerAssetState {
  return {
    roleId,
    balances: {},
    inventory: [],
    equipment: [],
    ledger: [],
    appliedOperations: [],
  };
}

export function grantRewards(input: GrantRewardsInput): GrantRewardsResult {
  if (input.state.appliedOperations.includes(input.operationId)) {
    return {
      ok: true,
      state: input.state,
      applied: false,
      ledgerEntries: input.state.ledger.filter((entry) => entry.operationId === input.operationId),
    };
  }

  const balances = { ...input.state.balances };
  const inventory = input.state.inventory.map((stack) => ({ ...stack }));
  const ledgerEntries: AssetLedgerEntry[] = [];

  if (!canFitInventoryRewards(input.state, input.rewards, input.currencyItemIds)) {
    return assetGrantError(input.state, "ERR_INVENTORY_FULL", "error.inventory_full");
  }

  input.rewards.forEach((reward, index) => {
    assertPositiveInteger(reward.amount, reward.itemId);

    if (input.currencyItemIds.includes(reward.itemId)) {
      balances[reward.itemId] = (balances[reward.itemId] ?? 0) + reward.amount;
    } else {
      addInventoryStack(inventory, reward);
    }

    ledgerEntries.push({
      ledgerId: `${input.operationId}:${index}`,
      roleId: input.state.roleId,
      source: input.source,
      operationId: input.operationId,
      itemId: reward.itemId,
      amount: reward.amount,
      bindRule: reward.bindRule,
      createdAt: input.createdAt,
    });
  });

  return {
    ok: true,
    state: {
      roleId: input.state.roleId,
      balances,
      inventory,
      equipment: input.state.equipment.map((equipment) => ({
        ...equipment,
        affixes: equipment.affixes.map((affix) => ({ ...affix })),
        buildTags: [...equipment.buildTags],
      })),
      ledger: [...input.state.ledger, ...ledgerEntries],
      appliedOperations: [...input.state.appliedOperations, input.operationId],
    },
    applied: true,
    ledgerEntries,
  };
}

export function createEquipmentInstance(input: {
  equipId: string;
  tierId: string;
  slot: EquipmentSlot;
  quality: EquipmentQuality;
  levelReq: number;
  bindRule: ForgeReward["bindRule"];
  affixes?: EquipmentInstance["affixes"];
  buildTags?: string[];
  battleScore?: number;
}): EquipmentInstance {
  return {
    equipId: input.equipId,
    tierId: input.tierId,
    slot: input.slot,
    quality: input.quality,
    levelReq: input.levelReq,
    refineLevel: 0,
    blessValue: 0,
    appendLevel: 0,
    bindRule: input.bindRule,
    affixes: input.affixes?.map((affix) => ({ ...affix })) ?? [],
    buildTags: [...(input.buildTags ?? [])],
    battleScore: input.battleScore ?? 0,
    equipped: false,
  };
}

export function getInventorySummary(state: PlayerAssetState): InventorySummary {
  const used = getBackpackUsed(state);
  const free = Math.max(MVP_INVENTORY_CAPACITY - used, 0);

  return {
    capacity: MVP_INVENTORY_CAPACITY,
    used,
    free,
    full: free === 0,
  };
}

export function equipItem(input: {
  state: PlayerAssetState;
  equipId: string;
  operationId: string;
  createdAt: number;
}): EquipmentMutationResult {
  if (input.state.appliedOperations.includes(input.operationId)) {
    return idempotentEquipmentResult(input.state, input.operationId);
  }

  const equipment = cloneEquipmentList(input.state.equipment);
  const target = equipment.find((item) => item.equipId === input.equipId);
  if (!target) {
    return equipmentError("ERR_EQUIPMENT_NOT_FOUND", "error.equipment_not_found");
  }

  if (target.equipped) {
    return equipmentError("ERR_EQUIPMENT_ALREADY_EQUIPPED", "error.equipment_already_equipped");
  }

  const previous = equipment.find((item) => item.equipped && item.slot === target.slot);
  if (previous) {
    previous.equipped = false;
  }
  target.equipped = true;

  return commitEquipmentMutation({
    state: input.state,
    equipment,
    operationId: input.operationId,
    createdAt: input.createdAt,
    itemId: target.equipId,
    amount: 1,
    bindRule: target.bindRule,
  });
}

export function unequipItem(input: {
  state: PlayerAssetState;
  equipId: string;
  operationId: string;
  createdAt: number;
}): EquipmentMutationResult {
  if (input.state.appliedOperations.includes(input.operationId)) {
    return idempotentEquipmentResult(input.state, input.operationId);
  }

  const currentSummary = getInventorySummary(input.state);
  if (currentSummary.free <= 0) {
    return equipmentError("ERR_INVENTORY_FULL", "error.inventory_full");
  }

  const equipment = cloneEquipmentList(input.state.equipment);
  const target = equipment.find((item) => item.equipId === input.equipId);
  if (!target) {
    return equipmentError("ERR_EQUIPMENT_NOT_FOUND", "error.equipment_not_found");
  }

  if (!target.equipped) {
    return equipmentError("ERR_EQUIPMENT_NOT_EQUIPPED", "error.equipment_not_equipped");
  }

  target.equipped = false;

  return commitEquipmentMutation({
    state: input.state,
    equipment,
    operationId: input.operationId,
    createdAt: input.createdAt,
    itemId: target.equipId,
    amount: 1,
    bindRule: target.bindRule,
  });
}

export function decomposeEquipment(input: {
  state: PlayerAssetState;
  equipIds: readonly string[];
  confirmQuality?: EquipmentQuality;
  operationId: string;
  createdAt: number;
}): DecomposeEquipmentResult {
  if (input.state.appliedOperations.includes(input.operationId)) {
    return idempotentDecomposeResult(input.state, input.operationId);
  }

  const uniqueEquipIds = Array.from(new Set(input.equipIds));
  if (uniqueEquipIds.length === 0) {
    return equipmentError("ERR_EQUIPMENT_NOT_FOUND", "error.equipment_not_found");
  }

  const equipment = cloneEquipmentList(input.state.equipment);
  const targets = uniqueEquipIds.map((equipId) =>
    equipment.find((item) => item.equipId === equipId),
  );
  if (targets.some((item) => !item)) {
    return equipmentError("ERR_EQUIPMENT_NOT_FOUND", "error.equipment_not_found");
  }

  const resolvedTargets = targets as EquipmentInstance[];
  if (resolvedTargets.some((item) => item.equipped)) {
    return equipmentError("ERR_EQUIPMENT_EQUIPPED", "error.equipment_equipped");
  }

  const maxQuality = highestQuality(resolvedTargets.map((item) => item.quality));
  if (requiresDecomposeConfirm(maxQuality) && input.confirmQuality !== maxQuality) {
    return equipmentError("ERR_DECOMPOSE_CONFIRM_REQUIRED", "error.decompose_confirm_required");
  }

  const removedIds = new Set(uniqueEquipIds);
  const stateAfterRemoval: PlayerAssetState = {
    ...input.state,
    equipment: input.state.equipment.filter((item) => !removedIds.has(item.equipId)),
  };
  const rewards = mergeRewards(resolvedTargets.flatMap(resolveDecomposeRewards));
  if (!canFitInventoryRewards(stateAfterRemoval, rewards, [])) {
    return equipmentError("ERR_INVENTORY_FULL", "error.inventory_full");
  }

  const balances = { ...input.state.balances };
  const inventory = input.state.inventory.map((stack) => ({ ...stack }));
  const ledgerEntries: AssetLedgerEntry[] = [];

  rewards.forEach((reward, index) => {
    addInventoryStack(inventory, reward);
    ledgerEntries.push({
      ledgerId: `${input.operationId}:${index}`,
      roleId: input.state.roleId,
      source: "equipment",
      operationId: input.operationId,
      itemId: reward.itemId,
      amount: reward.amount,
      bindRule: reward.bindRule,
      createdAt: input.createdAt,
    });
  });

  const nextState: PlayerAssetState = {
    roleId: input.state.roleId,
    balances,
    inventory,
    equipment: equipment.filter((item) => !removedIds.has(item.equipId)),
    ledger: [...input.state.ledger, ...ledgerEntries],
    appliedOperations: [...input.state.appliedOperations, input.operationId],
  };

  return {
    ok: true,
    state: nextState,
    rewards,
    ledgerEntries,
    removedEquipIds: uniqueEquipIds,
    battleScoreDelta: -sumBattleScore(resolvedTargets),
  };
}

export interface EquipmentMutationSuccess {
  ok: true;
  state: PlayerAssetState;
  ledgerEntries: AssetLedgerEntry[];
  battleScoreDelta: number;
}

export interface EquipmentMutationFailure {
  ok: false;
  errorCode: string;
  messageKey: string;
}

export type EquipmentMutationResult = EquipmentMutationSuccess | EquipmentMutationFailure;

export interface DecomposeEquipmentSuccess {
  ok: true;
  state: PlayerAssetState;
  rewards: ForgeReward[];
  ledgerEntries: AssetLedgerEntry[];
  removedEquipIds: string[];
  battleScoreDelta: number;
}

export type DecomposeEquipmentResult = DecomposeEquipmentSuccess | EquipmentMutationFailure;

function addInventoryStack(inventory: AssetStack[], reward: AssetStack): void {
  const existing = inventory.find(
    (stack) => stack.itemId === reward.itemId && stack.bindRule === reward.bindRule,
  );

  if (existing) {
    existing.amount += reward.amount;
    return;
  }

  inventory.push({ ...reward });
}

function canFitInventoryRewards(
  state: PlayerAssetState,
  rewards: readonly AssetStack[],
  currencyItemIds: readonly string[],
): boolean {
  const inventory = state.inventory.map((stack) => ({ ...stack }));
  for (const reward of rewards) {
    if (currencyItemIds.includes(reward.itemId)) {
      continue;
    }

    const existing = inventory.find(
      (stack) => stack.itemId === reward.itemId && stack.bindRule === reward.bindRule,
    );
    if (existing) {
      continue;
    }

    const used = inventory.length + state.equipment.filter((item) => !item.equipped).length;
    if (used >= MVP_INVENTORY_CAPACITY) {
      return false;
    }
    inventory.push({ ...reward });
  }

  return true;
}

function getBackpackUsed(state: PlayerAssetState): number {
  return state.inventory.length + state.equipment.filter((item) => !item.equipped).length;
}

function commitEquipmentMutation(input: {
  state: PlayerAssetState;
  equipment: EquipmentInstance[];
  operationId: string;
  createdAt: number;
  itemId: string;
  amount: number;
  bindRule: ForgeReward["bindRule"];
}): EquipmentMutationResult {
  const beforeScore = sumBattleScore(input.state.equipment.filter((item) => item.equipped));
  const afterScore = sumBattleScore(input.equipment.filter((item) => item.equipped));
  const ledgerEntry: AssetLedgerEntry = {
    ledgerId: `${input.operationId}:0`,
    roleId: input.state.roleId,
    source: "equipment",
    operationId: input.operationId,
    itemId: input.itemId,
    amount: input.amount,
    bindRule: input.bindRule,
    createdAt: input.createdAt,
  };

  return {
    ok: true,
    state: {
      roleId: input.state.roleId,
      balances: { ...input.state.balances },
      inventory: input.state.inventory.map((stack) => ({ ...stack })),
      equipment: input.equipment,
      ledger: [...input.state.ledger, ledgerEntry],
      appliedOperations: [...input.state.appliedOperations, input.operationId],
    },
    ledgerEntries: [ledgerEntry],
    battleScoreDelta: afterScore - beforeScore,
  };
}

function cloneEquipmentList(equipment: readonly EquipmentInstance[]): EquipmentInstance[] {
  return equipment.map((item) => ({
    ...item,
    affixes: item.affixes.map((affix) => ({ ...affix })),
    buildTags: [...item.buildTags],
  }));
}

function idempotentEquipmentResult(
  state: PlayerAssetState,
  operationId: string,
): EquipmentMutationResult {
  return {
    ok: true,
    state,
    ledgerEntries: state.ledger.filter((entry) => entry.operationId === operationId),
    battleScoreDelta: 0,
  };
}

function idempotentDecomposeResult(
  state: PlayerAssetState,
  operationId: string,
): DecomposeEquipmentResult {
  return {
    ok: true,
    state,
    rewards: state.ledger
      .filter((entry) => entry.operationId === operationId)
      .map((entry) => ({ itemId: entry.itemId, amount: entry.amount, bindRule: entry.bindRule })),
    ledgerEntries: state.ledger.filter((entry) => entry.operationId === operationId),
    removedEquipIds: [],
    battleScoreDelta: 0,
  };
}

function equipmentError(errorCode: string, messageKey: string): EquipmentMutationFailure {
  return { ok: false, errorCode, messageKey };
}

function assetGrantError(
  state: PlayerAssetState,
  errorCode: string,
  messageKey: string,
): GrantRewardsResult {
  return { ok: false, state, applied: false, ledgerEntries: [], errorCode, messageKey };
}

function resolveDecomposeRewards(equipment: EquipmentInstance): ForgeReward[] {
  const amountByQuality: Record<EquipmentQuality, number> = {
    white: 1,
    green: 3,
    blue: 6,
    purple: 12,
    orange: 30,
    red: 45,
  };

  const rewards: ForgeReward[] = [
    { itemId: "item_refine_stone", amount: amountByQuality[equipment.quality], bindRule: "bound" },
  ];

  if (equipment.quality === "orange" || equipment.quality === "red") {
    rewards.push({ itemId: "item_lingyun_shard", amount: 2, bindRule: "bound" });
  }

  return rewards;
}

function mergeRewards(rewards: ForgeReward[]): ForgeReward[] {
  const merged: ForgeReward[] = [];
  for (const reward of rewards) {
    const existing = merged.find(
      (item) => item.itemId === reward.itemId && item.bindRule === reward.bindRule,
    );
    if (existing) {
      existing.amount += reward.amount;
    } else {
      merged.push({ ...reward });
    }
  }

  return merged;
}

function requiresDecomposeConfirm(quality: EquipmentQuality): boolean {
  return qualityRank(quality) >= qualityRank("purple");
}

function highestQuality(qualities: EquipmentQuality[]): EquipmentQuality {
  return qualities.reduce((highest, quality) =>
    qualityRank(quality) > qualityRank(highest) ? quality : highest,
  );
}

function qualityRank(quality: EquipmentQuality): number {
  const ranks: Record<EquipmentQuality, number> = {
    white: 1,
    green: 2,
    blue: 3,
    purple: 4,
    orange: 5,
    red: 6,
  };

  return ranks[quality];
}

function sumBattleScore(equipment: readonly EquipmentInstance[]): number {
  return equipment.reduce((sum, item) => sum + item.battleScore, 0);
}

function assertPositiveInteger(amount: number, itemId: string): void {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error(`reward amount must be a positive integer: ${itemId}`);
  }
}
