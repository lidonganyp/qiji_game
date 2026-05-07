import { deterministicUnit } from "./random.js";
import type {
  AssetLedgerEntry,
  AssetStack,
  EquipmentInstance,
  PlayerAssetState,
} from "../types/asset.types.js";
import type { RefineConfig } from "../types/config.types.js";

export interface RefineAttemptInput {
  state: PlayerAssetState;
  equipId: string;
  targetLevel: number;
  config: RefineConfig;
  operationId: string;
  seed: string;
  createdAt: number;
}

export interface RefineAttemptSuccess {
  ok: true;
  state: PlayerAssetState;
  equip: EquipmentInstance;
  success: boolean;
  applied: boolean;
  previousLevel: number;
  resolvedLevel: number;
  previousBlessValue: number;
  resolvedBlessValue: number;
  consumed: AssetStack[];
  ledgerEntries: AssetLedgerEntry[];
}

export interface RefineAttemptFailure {
  ok: false;
  errorCode: string;
  messageKey: string;
}

export type RefineAttemptResult = RefineAttemptSuccess | RefineAttemptFailure;

export function attemptRefine(input: RefineAttemptInput): RefineAttemptResult {
  if (input.state.appliedOperations.includes(input.operationId)) {
    return idempotentRefineResult(input.state, input.operationId, input.equipId);
  }

  const equipment = cloneEquipmentList(input.state.equipment);
  const target = equipment.find((item) => item.equipId === input.equipId);
  if (!target) {
    return refineError("ERR_EQUIPMENT_NOT_FOUND", "error.equipment_not_found");
  }

  if (target.refineLevel >= 10 || input.targetLevel > 10) {
    return refineError("ERR_REFINE_MAX_LEVEL", "error.refine_max_level");
  }

  if (
    input.targetLevel !== target.refineLevel + 1 ||
    input.config.refineLevel !== input.targetLevel
  ) {
    return refineError("ERR_REFINE_TARGET_LEVEL", "error.refine_target_level");
  }

  if (
    !hasInventoryCost(input.state.inventory, input.config.costItems) ||
    !hasCurrencyCost(input.state.balances, input.config.costCurrency)
  ) {
    return refineError("ERR_ASSET_NOT_ENOUGH", "error.asset_not_enough");
  }

  const inventory = consumeInventoryCost(input.state.inventory, input.config.costItems);
  const balances = consumeCurrencyCost(input.state.balances, input.config.costCurrency);
  const previousLevel = target.refineLevel;
  const previousBlessValue = target.blessValue;
  const forcedByBless =
    typeof input.config.blessRequired === "number" &&
    previousBlessValue >= input.config.blessRequired;
  const success = forcedByBless || deterministicUnit(input.seed) < input.config.successRate;

  if (success) {
    target.refineLevel = input.targetLevel;
    target.blessValue = 0;
  } else {
    target.refineLevel = resolveFailedLevel(previousLevel, input.config.failRule);
    target.blessValue = input.targetLevel >= 10 ? previousBlessValue + 2 : previousBlessValue;
  }

  const itemLedgerEntries = input.config.costItems.map((cost, index) => ({
    ledgerId: `${input.operationId}:${index}`,
    roleId: input.state.roleId,
    source: "refine" as const,
    operationId: input.operationId,
    itemId: cost.itemId,
    amount: -cost.amount,
    bindRule: "bound" as const,
    createdAt: input.createdAt,
  }));
  const currencyLedgerEntries = Object.entries(input.config.costCurrency).map(
    ([itemId, amount], index) => ({
      ledgerId: `${input.operationId}:currency:${index}`,
      roleId: input.state.roleId,
      source: "refine" as const,
      operationId: input.operationId,
      itemId,
      amount: -amount,
      bindRule: "bound" as const,
      createdAt: input.createdAt,
    }),
  );
  const ledgerEntries = [...itemLedgerEntries, ...currencyLedgerEntries];

  const nextState: PlayerAssetState = {
    roleId: input.state.roleId,
    balances,
    inventory,
    equipment,
    ledger: [...input.state.ledger, ...ledgerEntries],
    appliedOperations: [...input.state.appliedOperations, input.operationId],
  };

  return {
    ok: true,
    state: nextState,
    equip: cloneEquipment(target),
    success,
    applied: true,
    previousLevel,
    resolvedLevel: target.refineLevel,
    previousBlessValue,
    resolvedBlessValue: target.blessValue,
    consumed: [
      ...input.config.costItems.map((cost) => ({
        itemId: cost.itemId,
        amount: cost.amount,
        bindRule: "bound" as const,
      })),
      ...Object.entries(input.config.costCurrency).map(([itemId, amount]) => ({
        itemId,
        amount,
        bindRule: "bound" as const,
      })),
    ],
    ledgerEntries,
  };
}

function idempotentRefineResult(
  state: PlayerAssetState,
  operationId: string,
  equipId: string,
): RefineAttemptResult {
  const equip = state.equipment.find((item) => item.equipId === equipId);
  if (!equip) {
    return refineError("ERR_EQUIPMENT_NOT_FOUND", "error.equipment_not_found");
  }

  const ledgerEntries = state.ledger.filter((entry) => entry.operationId === operationId);

  return {
    ok: true,
    state,
    equip: cloneEquipment(equip),
    success: false,
    applied: false,
    previousLevel: equip.refineLevel,
    resolvedLevel: equip.refineLevel,
    previousBlessValue: equip.blessValue,
    resolvedBlessValue: equip.blessValue,
    consumed: ledgerEntries.map((entry) => ({
      itemId: entry.itemId,
      amount: Math.abs(entry.amount),
      bindRule: entry.bindRule,
    })),
    ledgerEntries,
  };
}

function hasInventoryCost(
  inventory: readonly AssetStack[],
  costItems: readonly RefineConfig["costItems"][number][],
): boolean {
  return costItems.every((cost) => {
    const existing = inventory.find(
      (stack) => stack.itemId === cost.itemId && stack.bindRule === "bound",
    );
    return (existing?.amount ?? 0) >= cost.amount;
  });
}

function hasCurrencyCost(
  balances: Readonly<Record<string, number>>,
  costCurrency: Readonly<Record<string, number>>,
): boolean {
  return Object.entries(costCurrency).every(([itemId, amount]) => {
    if (!Number.isInteger(amount) || amount < 0) return false;
    return (balances[itemId] ?? 0) >= amount;
  });
}

function consumeInventoryCost(
  inventory: readonly AssetStack[],
  costItems: readonly RefineConfig["costItems"][number][],
): AssetStack[] {
  const next = inventory.map((stack) => ({ ...stack }));

  for (const cost of costItems) {
    const existing = next.find(
      (stack) => stack.itemId === cost.itemId && stack.bindRule === "bound",
    );
    if (!existing) {
      continue;
    }

    existing.amount -= cost.amount;
  }

  return next.filter((stack) => stack.amount > 0);
}

function consumeCurrencyCost(
  balances: Readonly<Record<string, number>>,
  costCurrency: Readonly<Record<string, number>>,
): Record<string, number> {
  const next = { ...balances };

  for (const [itemId, amount] of Object.entries(costCurrency)) {
    if (amount === 0) continue;
    next[itemId] = (next[itemId] ?? 0) - amount;
  }

  return next;
}

function resolveFailedLevel(previousLevel: number, failRule: RefineConfig["failRule"]): number {
  if (failRule === "keep") {
    return previousLevel;
  }

  if (failRule === "downgrade") {
    if (previousLevel >= 12) {
      return 12;
    }

    if (previousLevel >= 9) {
      return previousLevel - 1;
    }

    return 6;
  }

  if (failRule === "reset") {
    return 0;
  }

  return previousLevel;
}

function cloneEquipmentList(equipment: readonly EquipmentInstance[]): EquipmentInstance[] {
  return equipment.map(cloneEquipment);
}

function cloneEquipment(equipment: EquipmentInstance): EquipmentInstance {
  return {
    ...equipment,
    affixes: equipment.affixes.map((affix) => ({ ...affix })),
    buildTags: [...equipment.buildTags],
  };
}

function refineError(errorCode: string, messageKey: string): RefineAttemptFailure {
  return { ok: false, errorCode, messageKey };
}
