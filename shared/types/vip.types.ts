import type { AssetLedgerEntry, PlayerAssetState } from "./asset.types.js";

export interface VipLevelDefinition {
  vipLevel: number;
  totalRecharge: number;
  comboLimit: number;
  backpackBonus: number;
  extraDungeonCount: number;
  stallSlots: number;
  tradeSlots: number;
  dailyRefineStones: number;
  expBonus: number;
}

export interface VipState {
  vipLevel: number;
  totalRecharged: number;
  monthlyCardExpiry: number;
  lifetimeCard: boolean;
  dailyRefineClaimed: boolean;
}

export interface VipListRequest {
  meta: import("./api.types.js").ApiRequestMeta;
}

export interface VipListResponse {
  state: VipState;
  levels: VipLevelDefinition[];
}

export interface VipRechargeRequest {
  meta: import("./api.types.js").ApiRequestMeta;
  amount: number;
}

export interface VipRechargeResponse {
  state: VipState;
  vipLevelChanged: boolean;
  newVipLevel: number;
}

export interface VipClaimDailyRequest {
  meta: import("./api.types.js").ApiRequestMeta;
}

export interface VipClaimDailyResponse {
  state: VipState;
  rewards: { itemId: string; amount: number }[];
  assetApplied: boolean;
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
}
