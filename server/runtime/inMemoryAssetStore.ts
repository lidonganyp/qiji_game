import {
  createEquipmentInstance,
  createPlayerAssetState,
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
  EquipmentInstance,
  GrantRewardsResult,
  PlayerAssetState
} from "../../shared/types/asset.types.js";
import type { ForgeReward } from "../../shared/types/forge.types.js";
import type { RefineConfig } from "../../shared/types/config.types.js";

const MVP_CURRENCY_ITEM_IDS = ["item_lingshi"];

export class InMemoryAssetStore {
  private readonly states = new Map<string, PlayerAssetState>();

  getSnapshot(roleId: string): PlayerAssetState {
    return cloneState(this.getOrCreate(roleId));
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
