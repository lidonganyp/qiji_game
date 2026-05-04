import {
  createEquipmentInstance,
  createPlayerAssetState,
  MVP_INVENTORY_CAPACITY,
  decomposeEquipment,
  equipItem,
  grantRewards,
  unequipItem,
  type DecomposeEquipmentResult,
  type EquipmentMutationResult
} from "../../shared/domain/assets.js";
import { attemptRefine, type RefineAttemptResult } from "../../shared/domain/refine.js";
import type {
  AssetLedgerEntry,
  AssetStack,
  EquipmentInstance,
  GrantRewardsResult,
  PlayerAssetState
} from "../../shared/types/asset.types.js";
import type { ForgeReward } from "../../shared/types/forge.types.js";
import type { RefineConfig } from "../../shared/types/config.types.js";
import type { TradeListing } from "../../shared/types/trade.types.js";

const MVP_CURRENCY_ITEM_IDS = ["item_lingshi"];

export class InMemoryAssetStore {
  private readonly states = new Map<string, PlayerAssetState>();

  getSnapshot(roleId: string): PlayerAssetState {
    return cloneState(this.getOrCreate(roleId));
  }

  setSnapshotForTesting(state: PlayerAssetState): void {
    this.states.set(state.roleId, cloneState(state));
  }

  grantRewards(input: {
    roleId: string;
    rewards: readonly ForgeReward[];
    source: AssetLedgerEntry["source"];
    operationId: string;
    createdAt: number;
  }): GrantRewardsResult {
    const current = this.getOrCreate(input.roleId);
    const result = grantRewards({
      state: current,
      rewards: input.rewards,
      source: input.source,
      operationId: input.operationId,
      createdAt: input.createdAt,
      currencyItemIds: MVP_CURRENCY_ITEM_IDS
    });

    if (result.ok) {
      this.states.set(input.roleId, result.state);
    }

    if (!result.ok) {
      return { ...result, state: cloneState(result.state) };
    }

    return {
      ...result,
      state: cloneState(result.state),
      ledgerEntries: result.ledgerEntries.map((entry) => ({ ...entry }))
    };
  }

  addEquipment(input: {
    roleId: string;
    equipment: Omit<Parameters<typeof createEquipmentInstance>[0], "equipId"> & {
      equipId?: string;
    };
  }): EquipmentInstance {
    const current = this.getOrCreate(input.roleId);
    const equipment = createEquipmentInstance({
      ...input.equipment,
      equipId: input.equipment.equipId ?? `${input.roleId}:equip:${current.equipment.length + 1}`
    });

    current.equipment.push(equipment);
    this.states.set(input.roleId, current);
    return cloneEquipment(equipment);
  }

  equip(input: {
    roleId: string;
    equipId: string;
    operationId: string;
    createdAt: number;
  }): EquipmentMutationResult {
    const result = equipItem({ state: this.getOrCreate(input.roleId), ...input });
    return this.persistEquipmentMutation(result);
  }

  unequip(input: {
    roleId: string;
    equipId: string;
    operationId: string;
    createdAt: number;
  }): EquipmentMutationResult {
    const result = unequipItem({ state: this.getOrCreate(input.roleId), ...input });
    return this.persistEquipmentMutation(result);
  }

  decompose(input: {
    roleId: string;
    equipIds: readonly string[];
    confirmQuality?: Parameters<typeof decomposeEquipment>[0]["confirmQuality"];
    operationId: string;
    createdAt: number;
  }): DecomposeEquipmentResult {
    const result = decomposeEquipment({ state: this.getOrCreate(input.roleId), ...input });
    if (!result.ok) {
      return result;
    }

    this.states.set(input.roleId, result.state);
    return {
      ...result,
      state: cloneState(result.state),
      rewards: result.rewards.map((reward) => ({ ...reward })),
      ledgerEntries: result.ledgerEntries.map((entry) => ({ ...entry })),
      removedEquipIds: [...result.removedEquipIds]
    };
  }

  refine(input: {
    roleId: string;
    equipId: string;
    targetLevel: number;
    config: RefineConfig;
    operationId: string;
    seed: string;
    createdAt: number;
  }): RefineAttemptResult {
    const result = attemptRefine({ state: this.getOrCreate(input.roleId), ...input });
    if (!result.ok) {
      return result;
    }

    this.states.set(input.roleId, result.state);
    return {
      ...result,
      state: cloneState(result.state),
      equip: cloneEquipment(result.equip),
      consumed: result.consumed.map((stack) => ({ ...stack })),
      ledgerEntries: result.ledgerEntries.map((entry) => ({ ...entry }))
    };
  }

  reserveTradeItem(input: {
    roleId: string;
    itemId: string;
    quantity: number;
    operationId: string;
    createdAt: number;
  }): TradeAssetMutationResult {
    const current = this.getOrCreate(input.roleId);
    if (current.appliedOperations.includes(input.operationId)) {
      return idempotentTradeAssetResult(current, input.operationId);
    }
    if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
      return tradeAssetError("ERR_INVALID_TRADE_QUANTITY", "error.invalid_trade_quantity");
    }

    const inventory = current.inventory.map((stack) => ({ ...stack }));
    const removed = removeInventoryAmount(inventory, input.itemId, input.quantity, "unbound");
    if (!removed.ok) {
      if (hasSufficientBoundStack(current, input.itemId, input.quantity)) {
        return tradeAssetError("ERR_TRADE_BOUND_ITEM", "error.trade_bound_item");
      }
      return tradeAssetError("ERR_TRADE_ITEM_NOT_OWNED", "error.trade_item_not_owned");
    }
    const ledgerEntry = tradeLedgerEntry({
      state: current,
      operationId: input.operationId,
      itemId: input.itemId,
      amount: -input.quantity,
      bindRule: removed.bindRule,
      createdAt: input.createdAt,
      index: 0
    });
    const state = {
      ...cloneState(current),
      inventory,
      ledger: [...current.ledger, ledgerEntry],
      appliedOperations: [...current.appliedOperations, input.operationId]
    };
    this.states.set(input.roleId, state);

    return { ok: true, state: cloneState(state), ledgerEntries: [ledgerEntry], applied: true };
  }

  releaseTradeItem(input: {
    roleId: string;
    itemId: string;
    quantity: number;
    bindRule: ForgeReward["bindRule"];
    operationId: string;
    createdAt: number;
  }): TradeAssetMutationResult {
    const current = this.getOrCreate(input.roleId);
    if (current.appliedOperations.includes(input.operationId)) {
      return idempotentTradeAssetResult(current, input.operationId);
    }
    if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
      return tradeAssetError("ERR_INVALID_TRADE_QUANTITY", "error.invalid_trade_quantity");
    }
    const inventory = current.inventory.map((stack) => ({ ...stack }));
    addInventoryAmount(inventory, { itemId: input.itemId, amount: input.quantity, bindRule: input.bindRule });
    const ledgerEntry = tradeLedgerEntry({
      state: current,
      operationId: input.operationId,
      itemId: input.itemId,
      amount: input.quantity,
      bindRule: input.bindRule,
      createdAt: input.createdAt,
      index: 0
    });
    const state = {
      ...cloneState(current),
      inventory,
      ledger: [...current.ledger, ledgerEntry],
      appliedOperations: [...current.appliedOperations, input.operationId]
    };
    this.states.set(input.roleId, state);

    return { ok: true, state: cloneState(state), ledgerEntries: [ledgerEntry], applied: true };
  }

  settleTrade(input: {
    listing: TradeListing;
    buyerRoleId: string;
    tax: number;
    itemBindRule: ForgeReward["bindRule"];
    operationId: string;
    createdAt: number;
  }): TradeSettlementResult {
    const buyer = this.getOrCreate(input.buyerRoleId);
    const seller = this.getOrCreate(input.listing.sellerRoleId);
    if (buyer.appliedOperations.includes(input.operationId) && seller.appliedOperations.includes(input.operationId)) {
      return {
        ok: true,
        buyerState: cloneState(buyer),
        sellerState: cloneState(seller),
        ledgerEntries: [...buyer.ledger, ...seller.ledger].filter((entry) => entry.operationId === input.operationId),
        applied: false
      };
    }
    if (input.buyerRoleId === input.listing.sellerRoleId) {
      return tradeSettlementError("ERR_CANNOT_BUY_OWN", "error.cannot_buy_own");
    }
    if (buyer.appliedOperations.includes(input.operationId) || seller.appliedOperations.includes(input.operationId)) {
      return tradeSettlementError("ERR_TRADE_PARTIAL_SETTLEMENT", "error.trade_partial_settlement");
    }

    const currencyItemId = tradeCurrencyItemId(input.listing.currency);
    const price = input.listing.price;
    if (!Number.isInteger(price) || price <= 0 || !Number.isInteger(input.listing.quantity) || input.listing.quantity <= 0) {
      return tradeSettlementError("ERR_INVALID_LISTING", "error.invalid_listing");
    }
    if ((buyer.balances[currencyItemId] ?? 0) < price) {
      return tradeSettlementError("ERR_TRADE_INSUFFICIENT_FUNDS", "error.trade_insufficient_funds");
    }
    if (!canFitInventory(buyer, { itemId: input.listing.itemId, amount: input.listing.quantity, bindRule: input.itemBindRule })) {
      return tradeSettlementError("ERR_INVENTORY_FULL", "error.inventory_full");
    }

    const buyerInventory = buyer.inventory.map((stack) => ({ ...stack }));
    addInventoryAmount(buyerInventory, { itemId: input.listing.itemId, amount: input.listing.quantity, bindRule: input.itemBindRule });
    const buyerBalances = { ...buyer.balances, [currencyItemId]: (buyer.balances[currencyItemId] ?? 0) - price };
    const sellerBalances = {
      ...seller.balances,
      [currencyItemId]: (seller.balances[currencyItemId] ?? 0) + price - input.tax
    };
    const buyerLedgerEntries = [
      tradeLedgerEntry({ state: buyer, operationId: input.operationId, itemId: currencyItemId, amount: -price, bindRule: "unbound", createdAt: input.createdAt, index: 0 }),
      tradeLedgerEntry({ state: buyer, operationId: input.operationId, itemId: input.listing.itemId, amount: input.listing.quantity, bindRule: input.itemBindRule, createdAt: input.createdAt, index: 1 })
    ];
    const sellerLedgerEntries = [
      tradeLedgerEntry({ state: seller, operationId: input.operationId, itemId: currencyItemId, amount: price - input.tax, bindRule: "unbound", createdAt: input.createdAt, index: 2 })
    ];

    const buyerState = {
      ...cloneState(buyer),
      balances: buyerBalances,
      inventory: buyerInventory,
      ledger: [...buyer.ledger, ...buyerLedgerEntries],
      appliedOperations: [...buyer.appliedOperations, input.operationId]
    };
    const sellerState = {
      ...cloneState(seller),
      balances: sellerBalances,
      ledger: [...seller.ledger, ...sellerLedgerEntries],
      appliedOperations: [...seller.appliedOperations, input.operationId]
    };
    this.states.set(input.buyerRoleId, buyerState);
    this.states.set(input.listing.sellerRoleId, sellerState);

    return {
      ok: true,
      buyerState: cloneState(buyerState),
      sellerState: cloneState(sellerState),
      ledgerEntries: [...buyerLedgerEntries, ...sellerLedgerEntries],
      applied: true
    };
  }

  private getOrCreate(roleId: string): PlayerAssetState {
    const existing = this.states.get(roleId);
    if (existing) {
      return existing;
    }

    const created = createPlayerAssetState(roleId);
    this.states.set(roleId, created);
    return created;
  }

  private persistEquipmentMutation(result: EquipmentMutationResult): EquipmentMutationResult {
    if (!result.ok) {
      return result;
    }

    this.states.set(result.state.roleId, result.state);
    return {
      ...result,
      state: cloneState(result.state),
      ledgerEntries: result.ledgerEntries.map((entry) => ({ ...entry }))
    };
  }
}

export type TradeAssetMutationResult = TradeAssetMutationSuccess | TradeAssetMutationFailure;

export interface TradeAssetMutationSuccess {
  ok: true;
  state: PlayerAssetState;
  ledgerEntries: AssetLedgerEntry[];
  applied: boolean;
}

export interface TradeAssetMutationFailure {
  ok: false;
  errorCode: string;
  messageKey: string;
}

export type TradeSettlementResult = TradeSettlementSuccess | TradeAssetMutationFailure;

export interface TradeSettlementSuccess {
  ok: true;
  buyerState: PlayerAssetState;
  sellerState: PlayerAssetState;
  ledgerEntries: AssetLedgerEntry[];
  applied: boolean;
}

function cloneState(state: PlayerAssetState): PlayerAssetState {
  return {
    roleId: state.roleId,
    balances: { ...state.balances },
    inventory: state.inventory.map((stack) => ({ ...stack })),
    equipment: state.equipment.map((equipment) => ({
      ...equipment,
      affixes: equipment.affixes.map((affix) => ({ ...affix })),
      buildTags: [...equipment.buildTags]
    })),
    ledger: state.ledger.map((entry) => ({ ...entry })),
    appliedOperations: [...state.appliedOperations]
  };
}

function cloneEquipment(equipment: EquipmentInstance): EquipmentInstance {
  return {
    ...equipment,
    affixes: equipment.affixes.map((affix) => ({ ...affix })),
    buildTags: [...equipment.buildTags]
  };
}

function removeInventoryAmount(
  inventory: AssetStack[],
  itemId: string,
  amount: number,
  requiredBindRule?: ForgeReward["bindRule"]
): { ok: true; bindRule: ForgeReward["bindRule"] } | { ok: false } {
  const stack = inventory.find((item) => item.itemId === itemId && item.amount >= amount && (!requiredBindRule || item.bindRule === requiredBindRule));
  if (!stack) {
    return { ok: false };
  }

  stack.amount -= amount;
  const bindRule = stack.bindRule;
  if (stack.amount === 0) {
    inventory.splice(inventory.indexOf(stack), 1);
  }
  return { ok: true, bindRule };
}

function addInventoryAmount(inventory: AssetStack[], reward: AssetStack): void {
  const existing = inventory.find((stack) => stack.itemId === reward.itemId && stack.bindRule === reward.bindRule);
  if (existing) {
    existing.amount += reward.amount;
    return;
  }
  inventory.push({ ...reward });
}

function canFitInventory(state: PlayerAssetState, reward: AssetStack): boolean {
  return state.inventory.some((stack) => stack.itemId === reward.itemId && stack.bindRule === reward.bindRule)
    || state.inventory.length + state.equipment.filter((item) => !item.equipped).length < MVP_INVENTORY_CAPACITY;
}

function hasSufficientBoundStack(state: PlayerAssetState, itemId: string, amount: number): boolean {
  return state.inventory.some((stack) => stack.itemId === itemId && stack.bindRule !== "unbound" && stack.amount >= amount);
}

function tradeLedgerEntry(input: {
  state: PlayerAssetState;
  operationId: string;
  itemId: string;
  amount: number;
  bindRule: ForgeReward["bindRule"];
  createdAt: number;
  index: number;
}): AssetLedgerEntry {
  return {
    ledgerId: `${input.operationId}:${input.index}`,
    roleId: input.state.roleId,
    source: "trade",
    operationId: input.operationId,
    itemId: input.itemId,
    amount: input.amount,
    bindRule: input.bindRule,
    createdAt: input.createdAt
  };
}

function idempotentTradeAssetResult(state: PlayerAssetState, operationId: string): TradeAssetMutationResult {
  return {
    ok: true,
    state: cloneState(state),
    ledgerEntries: state.ledger.filter((entry) => entry.operationId === operationId).map((entry) => ({ ...entry })),
    applied: false
  };
}

function tradeAssetError(errorCode: string, messageKey: string): TradeAssetMutationFailure {
  return { ok: false, errorCode, messageKey };
}

function tradeSettlementError(errorCode: string, messageKey: string): TradeAssetMutationFailure {
  return { ok: false, errorCode, messageKey };
}

function tradeCurrencyItemId(currency: TradeListing["currency"]): string {
  return currency === "lingshi" ? "item_lingshi" : "xianyu_unbound";
}
