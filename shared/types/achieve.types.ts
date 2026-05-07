import type { ApiRequestMeta } from "./api.types.js";
import type { AssetLedgerEntry, PlayerAssetState } from "./asset.types.js";

export type AchievementId = string;

export type AchievementCategory =
  | "combat"
  | "collection"
  | "exploration"
  | "social"
  | "milestone"
  | "hidden";

export interface AchievementDefinition {
  achievementId: AchievementId;
  category: AchievementCategory;
  name: string;
  descriptionKey: string;
  tiers: AchievementTier[];
  isHidden: boolean;
}

export interface AchievementTier {
  tier: number;
  targetValue: number;
  rewards: { itemId: string; amount: number }[];
  titleReward?: string;
}

export interface AchievementProgress {
  achievementId: AchievementId;
  currentValue: number;
  completedTiers: number[];
  maxTier: number;
}

export interface AchievementState {
  achievements: AchievementProgress[];
  totalPoints: number;
}

export interface AchievementUpdateRequest {
  meta: ApiRequestMeta;
  achievementId: AchievementId;
  increment: number;
}

export interface AchievementUpdateResponse {
  achievement: AchievementProgress;
  newlyCompletedTiers: number[];
  rewards: { tier: number; items: { itemId: string; amount: number }[]; title?: string }[];
  assetApplied: boolean;
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
}

export type CheckInDay = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface CheckInReward {
  day: CheckInDay;
  rewards: { itemId: string; amount: number }[];
  isSpecial: boolean;
}

export interface CheckInState {
  currentDay: CheckInDay;
  checkedInDays: CheckInDay[];
  lastCheckInAt: number;
  cycleStartAt: number;
}

export interface CheckInRequest {
  meta: ApiRequestMeta;
}

export interface CheckInResponse {
  day: CheckInDay;
  rewards: { itemId: string; amount: number }[];
  isSpecial: boolean;
  nextDay: CheckInDay;
  assetApplied: boolean;
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
}

export type BattlePassType = "free" | "premium";

export interface BattlePassLevel {
  level: number;
  expRequired: number;
  freeRewards: { itemId: string; amount: number }[];
  premiumRewards: { itemId: string; amount: number }[];
}

export interface BattlePassState {
  currentLevel: number;
  currentExp: number;
  hasPremium: boolean;
  claimedFreeLevels: number[];
  claimedPremiumLevels: number[];
  seasonId: string;
}

export interface BattlePassExpRequest {
  meta: ApiRequestMeta;
  exp: number;
}

export interface BattlePassExpResponse {
  previousLevel: number;
  newLevel: number;
  currentExp: number;
  newUnlocks: BattlePassLevel[];
}

export interface BattlePassClaimRequest {
  meta: ApiRequestMeta;
  level: number;
  passType: BattlePassType;
}

export interface BattlePassClaimResponse {
  level: number;
  passType: BattlePassType;
  rewards: { itemId: string; amount: number }[];
  assetApplied: boolean;
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
}
