import type { ApiResult } from "../../shared/types/api.types.js";
import type { AssetLedgerEntry, PlayerAssetState } from "../../shared/types/asset.types.js";
import type { ForgeReward } from "../../shared/types/forge.types.js";
import { InMemoryAssetStore } from "./inMemoryAssetStore.js";

export interface AppliedRewardAssets {
  assetApplied: boolean;
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
}

export function toBoundRewards(items: readonly { itemId: string; amount: number; bindRule?: ForgeReward["bindRule"] }[]): ForgeReward[] {
  return items.map((item) => ({
    itemId: item.itemId,
    amount: item.amount,
    bindRule: item.bindRule ?? "bound"
  }));
}

export function applyRewardAssets(input: {
  assetStore: InMemoryAssetStore;
  roleId: string;
  rewards: readonly ForgeReward[];
  source: AssetLedgerEntry["source"];
  operationId: string;
  createdAt: number;
}): ApiResult<AppliedRewardAssets> {
  if (input.rewards.length === 0) {
    return {
      ok: true,
      data: {
        assetApplied: false,
        ledgerEntries: [],
        assetSnapshot: input.assetStore.getSnapshot(input.roleId)
      }
    };
  }

  const grant = input.assetStore.grantRewards({
    roleId: input.roleId,
    rewards: input.rewards,
    source: input.source,
    operationId: input.operationId,
    createdAt: input.createdAt
  });

  if (!grant.ok) {
    return { ok: false, errorCode: grant.errorCode, messageKey: grant.messageKey };
  }

  return {
    ok: true,
    data: {
      assetApplied: grant.applied,
      ledgerEntries: grant.ledgerEntries,
      assetSnapshot: grant.state
    }
  };
}

export function emptyRewardAssets(assetStore: InMemoryAssetStore, roleId: string): AppliedRewardAssets {
  return {
    assetApplied: false,
    ledgerEntries: [],
    assetSnapshot: assetStore.getSnapshot(roleId)
  };
}
