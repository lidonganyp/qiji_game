import type { DungeonGrade } from "../types/dungeon.types.js";
import type { RedDotPriority } from "../types/retention.types.js";

export interface TutorialStepDef {
  stepId: string;
  order: number;
  durationSec: number;
  skippable: boolean;
}

export const TUTORIAL_STEPS: readonly TutorialStepDef[] = [
  { stepId: "class_select", order: 1, durationSec: 30, skippable: true },
  { stepId: "first_chop", order: 2, durationSec: 60, skippable: true },
  { stepId: "first_combo", order: 3, durationSec: 30, skippable: true },
  { stepId: "first_equip", order: 4, durationSec: 30, skippable: true },
  { stepId: "first_refine", order: 5, durationSec: 30, skippable: true },
  { stepId: "power_display", order: 6, durationSec: 30, skippable: true },
  { stepId: "map_nav", order: 7, durationSec: 30, skippable: true }
];

export function getNextTutorialStep(
  completedSteps: readonly string[]
): string | null {
  for (const step of TUTORIAL_STEPS) {
    if (!completedSteps.includes(step.stepId)) {
      return step.stepId;
    }
  }
  return null;
}

export function isTutorialComplete(completedSteps: readonly string[]): boolean {
  return TUTORIAL_STEPS.every((step) => completedSteps.includes(step.stepId));
}

export interface ProgressiveUnlockDef {
  minutesFromStart: number;
  features: string[];
}

export const PROGRESSIVE_UNLOCKS: readonly ProgressiveUnlockDef[] = [
  { minutesFromStart: 0, features: ["chop", "equipment"] },
  { minutesFromStart: 3, features: ["refine"] },
  { minutesFromStart: 5, features: ["backpack", "dismantle"] },
  { minutesFromStart: 10, features: ["map_switch", "npc"] },
  { minutesFromStart: 15, features: ["skill_hint"] },
  { minutesFromStart: 30, features: ["dungeon_entry", "daily_task"] }
];

export function getUnlockedFeatures(
  minutesSinceStart: number
): string[] {
  const features: string[] = [];
  for (const unlock of PROGRESSIVE_UNLOCKS) {
    if (minutesSinceStart >= unlock.minutesFromStart) {
      features.push(...unlock.features);
    }
  }
  return features;
}

export function isFeatureUnlocked(
  feature: string,
  minutesSinceStart: number
): boolean {
  return getUnlockedFeatures(minutesSinceStart).includes(feature);
}

export interface NewbieProtectionConfig {
  refineSuccessBonus: number;
  refineBonusMaxLevel: number;
  dropQualityBoost: number;
  dropBoostCount: number;
  protectionDurationMin: number;
}

export const NEWBIE_PROTECTION: NewbieProtectionConfig = {
  refineSuccessBonus: 0.2,
  refineBonusMaxLevel: 6,
  dropQualityBoost: 1,
  dropBoostCount: 10,
  protectionDurationMin: 60
};

export function isNewbieProtected(
  minutesSinceStart: number
): boolean {
  return minutesSinceStart < NEWBIE_PROTECTION.protectionDurationMin;
}

export function getNewbieRefineSuccessBonus(
  refineLevel: number,
  minutesSinceStart: number
): number {
  if (!isNewbieProtected(minutesSinceStart)) return 0;
  if (refineLevel > NEWBIE_PROTECTION.refineBonusMaxLevel) return 0;
  return NEWBIE_PROTECTION.refineSuccessBonus;
}

export function getNewbieDropQualityBoost(
  dropCount: number,
  minutesSinceStart: number
): number {
  if (!isNewbieProtected(minutesSinceStart)) return 0;
  if (dropCount >= NEWBIE_PROTECTION.dropBoostCount) return 0;
  return NEWBIE_PROTECTION.dropQualityBoost;
}

export interface DailyActivityConfig {
  points: number;
  estimatedTimeMin: number;
}

export const DAILY_ACTIVITY_CHESTS: readonly DailyActivityConfig[] = [
  { points: 20, estimatedTimeMin: 5 },
  { points: 50, estimatedTimeMin: 12 },
  { points: 80, estimatedTimeMin: 20 },
  { points: 100, estimatedTimeMin: 35 },
  { points: 150, estimatedTimeMin: 45 }
];

export function getNextActivityChest(
  currentPoints: number,
  claimedPoints: readonly number[]
): DailyActivityConfig | null {
  for (const chest of DAILY_ACTIVITY_CHESTS) {
    if (
      currentPoints >= chest.points &&
      !claimedPoints.includes(chest.points)
    ) {
      return chest;
    }
  }
  return null;
}

export function getMaxDailyActivityPoints(): number {
  return DAILY_ACTIVITY_CHESTS[DAILY_ACTIVITY_CHESTS.length - 1].points;
}

export interface RedDotRule {
  entryKey: string;
  priority: RedDotPriority;
  condition: (state: RedDotCheckState) => boolean;
  clearRule: "on_view" | "on_action" | "on_claim" | "manual";
}

export interface RedDotCheckState {
  backpackFull: boolean;
  hasExpiringMailAttachment: boolean;
  hasPaymentPending: boolean;
  hasActivityExpiring: boolean;
  hasHigherPowerEquip: boolean;
  hasDailyReward: boolean;
  hasOfflineIncome: boolean;
  qiFull: boolean;
  hasDungeonAttempts: boolean;
  hasFriendOnline: boolean;
  hasRankingChange: boolean;
  hasShopDiscount: boolean;
  hasAchievementProgress: boolean;
  guildAbyssOpen: boolean;
}

export function evaluateRedDots(state: RedDotCheckState): RedDotRule[] {
  const allRules: RedDotRule[] = [
    {
      entryKey: "backpack_full",
      priority: "P0",
      condition: (s) => s.backpackFull,
      clearRule: "on_action"
    },
    {
      entryKey: "mail_expiring",
      priority: "P0",
      condition: (s) => s.hasExpiringMailAttachment,
      clearRule: "on_claim"
    },
    {
      entryKey: "payment_pending",
      priority: "P0",
      condition: (s) => s.hasPaymentPending,
      clearRule: "on_claim"
    },
    {
      entryKey: "activity_expiring",
      priority: "P0",
      condition: (s) => s.hasActivityExpiring,
      clearRule: "on_view"
    },
    {
      entryKey: "higher_power_equip",
      priority: "P1",
      condition: (s) => s.hasHigherPowerEquip,
      clearRule: "on_view"
    },
    {
      entryKey: "daily_reward",
      priority: "P1",
      condition: (s) => s.hasDailyReward,
      clearRule: "on_claim"
    },
    {
      entryKey: "offline_income",
      priority: "P1",
      condition: (s) => s.hasOfflineIncome,
      clearRule: "on_claim"
    },
    {
      entryKey: "qi_full",
      priority: "P1",
      condition: (s) => s.qiFull,
      clearRule: "on_view"
    },
    {
      entryKey: "dungeon_attempts",
      priority: "P1",
      condition: (s) => s.hasDungeonAttempts,
      clearRule: "on_view"
    },
    {
      entryKey: "friend_online",
      priority: "P2",
      condition: (s) => s.hasFriendOnline,
      clearRule: "on_view"
    },
    {
      entryKey: "ranking_change",
      priority: "P2",
      condition: (s) => s.hasRankingChange,
      clearRule: "on_view"
    },
    {
      entryKey: "shop_discount",
      priority: "P2",
      condition: (s) => s.hasShopDiscount,
      clearRule: "on_view"
    },
    {
      entryKey: "achievement_progress",
      priority: "P2",
      condition: (s) => s.hasAchievementProgress,
      clearRule: "on_claim"
    },
    {
      entryKey: "guild_abyss_open",
      priority: "P1",
      condition: (s) => s.guildAbyssOpen,
      clearRule: "on_view"
    }
  ];

  return allRules.filter((rule) => rule.condition(state));
}

export function aggregateRedDots(
  rules: readonly RedDotRule[]
): { entryKey: string; priority: RedDotPriority; count: number }[] {
  const aggregated = new Map<string, { priority: RedDotPriority; count: number }>();

  for (const rule of rules) {
    const existing = aggregated.get(rule.entryKey);
    if (!existing) {
      aggregated.set(rule.entryKey, { priority: rule.priority, count: 1 });
    } else {
      if (priorityRank(rule.priority) < priorityRank(existing.priority)) {
        existing.priority = rule.priority;
      }
      existing.count += 1;
    }
  }

  return Array.from(aggregated.entries()).map(([entryKey, value]) => ({
    entryKey,
    priority: value.priority,
    count: value.count
  }));
}

function priorityRank(p: RedDotPriority): number {
  switch (p) {
    case "P0": return 0;
    case "P1": return 1;
    case "P2": return 2;
  }
}

export function calculateMailExpiry(
  mailType: string,
  sentAt: number
): number {
  switch (mailType) {
    case "payment":
      return sentAt + 30 * 24 * 60 * 60 * 1000;
    case "compensation":
      return sentAt + 14 * 24 * 60 * 60 * 1000;
    default:
      return sentAt + 7 * 24 * 60 * 60 * 1000;
  }
}

export function getMailMaxCapacity(vipLevel: number): number {
  return Math.min(200, 100 + vipLevel * 10);
}

export function getMailAttachmentMaxCount(): number {
  return 8;
}

export interface LeaderboardRewardRule {
  type: string;
  updateFrequency: "realtime" | "daily" | "weekly";
  topN: number;
  rewardKey: string;
}

export const LEADERBOARD_REWARDS: readonly LeaderboardRewardRule[] = [
  { type: "power", updateFrequency: "realtime", topN: 10, rewardKey: "xianyu_bound" },
  { type: "level", updateFrequency: "realtime", topN: 10, rewardKey: "xiuwei_potion" },
  { type: "wealth", updateFrequency: "daily", topN: 10, rewardKey: "lingshi" },
  { type: "guild", updateFrequency: "weekly", topN: 3, rewardKey: "guild_funds" }
];

export function getLeaderboardUpdateInterval(type: string): number {
  const rule = LEADERBOARD_REWARDS.find((r) => r.type === type);
  if (!rule) return 60 * 1000;

  switch (rule.updateFrequency) {
    case "realtime": return 5 * 1000;
    case "daily": return 24 * 60 * 60 * 1000;
    case "weekly": return 7 * 24 * 60 * 60 * 1000;
  }
}
