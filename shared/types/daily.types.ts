import type { ApiRequestMeta } from "./api.types.js";
import type { AssetLedgerEntry, PlayerAssetState } from "./asset.types.js";

export type DailyTaskId = string;

export type DailyTaskCategory = "combat" | "dungeon" | "social" | "equipment" | "special";

export interface DailyTaskDefinition {
  taskId: DailyTaskId;
  category: DailyTaskCategory;
  name: string;
  descriptionKey: string;
  targetCount: number;
  rewardExp: number;
  rewardGold: number;
  rewardItems: { itemId: string; amount: number }[];
  activityPoints: number;
  resetAt: "daily" | "weekly";
}

export interface DailyTaskProgress {
  taskId: DailyTaskId;
  currentCount: number;
  targetCount: number;
  claimed: boolean;
}

export interface DailyTaskState {
  tasks: DailyTaskProgress[];
  activityPoints: number;
  lastResetAt: number;
}

export interface DailyTaskUpdateRequest {
  meta: ApiRequestMeta;
  taskId: DailyTaskId;
  increment: number;
}

export interface DailyTaskUpdateResponse {
  task: DailyTaskProgress;
  completed: boolean;
}

export interface DailyTaskClaimRequest {
  meta: ApiRequestMeta;
  taskId: DailyTaskId;
}

export interface DailyTaskClaimResponse {
  task: DailyTaskProgress;
  rewards: { exp: number; gold: number; items: { itemId: string; amount: number }[] };
  assetApplied: boolean;
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
}

export interface ActivityReward {
  pointsRequired: number;
  rewards: { itemId: string; amount: number }[];
  claimed: boolean;
}

export interface OfflineGainState {
  lastOnlineAt: number;
  maxOfflineHours: number;
  efficiencyRate: number;
}

export interface OfflineGainCalcRequest {
  meta: ApiRequestMeta;
}

export interface OfflineGainCalcResponse {
  offlineSec: number;
  expGained: number;
  goldGained: number;
  itemsGained: { itemId: string; amount: number }[];
}
