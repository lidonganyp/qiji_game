import type { ApiRequestMeta } from "./api.types.js";
import type { AssetLedgerEntry, PlayerAssetState } from "./asset.types.js";
import type { MailType } from "./mail.types.js";
import type { LeaderboardType } from "./leaderboard.types.js";

export type TutorialStepId =
  | "class_select"
  | "first_chop"
  | "first_combo"
  | "first_equip"
  | "first_refine"
  | "power_display"
  | "map_nav";

export type RedDotPriority = "P0" | "P1" | "P2";

export type RedDotClearRule = "on_view" | "on_action" | "on_claim" | "manual";

export interface TutorialStep {
  stepId: TutorialStepId;
  order: number;
  durationSec: number;
  contentKey: string;
  target: string;
  skippable: boolean;
}

export interface TutorialProgress {
  currentStep: TutorialStepId;
  completedSteps: TutorialStepId[];
  skipped: boolean;
}

export interface TutorialCompleteRequest {
  meta: ApiRequestMeta;
  stepId: TutorialStepId;
}

export interface TutorialCompleteResponse {
  stepId: TutorialStepId;
  rewards: { itemId: string; amount: number; bindRule: "bound" }[];
  assetApplied: boolean;
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
  nextStep?: TutorialStepId;
  allCompleted: boolean;
}

export interface ProgressiveUnlock {
  minutesFromStart: number;
  unlockedFeatures: string[];
}

export interface NewbieProtection {
  refineSuccessBonus: number;
  refineBonusMaxLevel: number;
  dropQualityBoost: number;
  dropBoostCount: number;
  protectionDurationMin: number;
}

export interface TutorialStageReward {
  stage: string;
  condition: string;
  rewards: { itemId: string; amount: number }[];
  purpose: string;
}

export interface DailyTask {
  taskId: string;
  name: string;
  condition: string;
  rewards: { itemId: string; amount: number }[];
  activityPoints: number;
}

export interface ActivityChest {
  requiredPoints: number;
  estimatedTimeMin: number;
  rewards: { itemId: string; amount: number }[];
  note: string;
}

export interface DailyTaskProgress {
  taskId: string;
  current: number;
  target: number;
  claimed: boolean;
}

export interface DailyTaskClaimRequest {
  meta: ApiRequestMeta;
  taskId: string;
}

export interface DailyTaskClaimResponse {
  taskId: string;
  rewards: { itemId: string; amount: number; bindRule: "bound" }[];
  assetApplied: boolean;
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
  activityPoints: number;
}

export interface ActivityChestClaimRequest {
  meta: ApiRequestMeta;
  points: number;
}

export interface ActivityChestClaimResponse {
  points: number;
  rewards: { itemId: string; amount: number; bindRule: "bound" }[];
  assetApplied: boolean;
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
}

export interface Achievement {
  achievementId: string;
  category: "growth" | "combat" | "equipment" | "refine" | "social";
  name: string;
  condition: string;
  rewards: { itemId: string; amount: number }[];
}

export interface AchievementProgress {
  achievementId: string;
  current: number;
  target: number;
  completed: boolean;
  claimed: boolean;
}

export interface AchievementClaimRequest {
  meta: ApiRequestMeta;
  achievementId: string;
}

export interface AchievementClaimResponse {
  achievementId: string;
  rewards: { itemId: string; amount: number; bindRule: "bound" }[];
  assetApplied: boolean;
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
}

export interface LeaderboardEntry {
  rank: number;
  roleId: string;
  name: string;
  level: number;
  rebirth: number;
  value: number;
}

export interface LeaderboardRequest {
  meta: ApiRequestMeta;
  type: LeaderboardType;
  page?: number;
}

export interface LeaderboardResponse {
  type: LeaderboardType;
  entries: LeaderboardEntry[];
  myRank?: number;
  myValue?: number;
  nextUpdateAt: number;
}

export interface MailMessage {
  mailId: string;
  type: MailType;
  senderName: string;
  title: string;
  content: string;
  attachments: { itemId: string; amount: number; bindRule: "bound" | "unbound" }[];
  hasAttachment: boolean;
  attachmentClaimed: boolean;
  read: boolean;
  sentAt: number;
  expiresAt: number;
}

export interface MailListRequest {
  meta: ApiRequestMeta;
  page?: number;
}

export interface MailListResponse {
  mails: MailMessage[];
  total: number;
  maxCapacity: number;
}

export interface MailClaimRequest {
  meta: ApiRequestMeta;
  mailId: string;
  claimAll?: boolean;
}

export interface MailClaimResponse {
  mailId?: string;
  claimedCount: number;
  rewards: { itemId: string; amount: number; bindRule: "bound" | "unbound" }[];
  assetApplied: boolean;
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
  backpackFullItems?: { itemId: string; amount: number }[];
}

export interface RedDotState {
  entryKey: string;
  priority: RedDotPriority;
  count: number;
  visible: boolean;
}

export interface RedDotSyncResponse {
  redDots: RedDotState[];
  serverTime: number;
}

export interface RedDotClearRequest {
  meta: ApiRequestMeta;
  entryKey: string;
}

export interface SevenDayTask {
  day: number;
  mainTask: { description: string; rewards: { itemId: string; amount: number }[] };
  optionalTasks: { description: string; rewards: { itemId: string; amount: number }[] }[];
}
