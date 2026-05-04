import type { ApiRequestMeta } from "./api.types.js";
import type { AssetLedgerEntry, PlayerAssetState } from "./asset.types.js";

export type DungeonType = "blood_shadow" | "demon_abyss" | "red_flame" | "element_trial" | "guild_abyss";

export type DungeonLayer =
  | "I"
  | "II"
  | "III"
  | "IV"
  | "V"
  | "VI"
  | "VII";

export type DungeonGrade = "S" | "A" | "B" | "C";

export type BattleStrategy = "steady" | "burst" | "qi_save";

export type RedFlameStrategy = "aggressive" | "defensive" | "harvester";

export interface DungeonLayerConfig {
  layer: DungeonLayer;
  recommendedLevel: [number, number];
  rebirthReq: number;
  equipmentTier: string[];
  monsterStrengthMultiplier: number;
  rewardMultiplier: number;
  targetPlayer: string;
}

export interface BloodShadowConfig {
  dungeonId: string;
  dungeonType: "blood_shadow";
  dailyLimit: number;
  vipExtraLimit: number;
  durationSec: number;
  entryCost: { itemId: string; amount: number };
  freeTokensPerDay: number;
  phases: BloodShadowPhase[];
  gradeRules: GradeRule[];
}

export interface BloodShadowPhase {
  phaseNo: number;
  name: string;
  description: string;
  mechanicDesc: string;
}

export interface GradeRule {
  grade: DungeonGrade;
  timeThresholdSec: number;
  maxDeaths: number;
  minComboPeak: number;
}

export interface DemonAbyssConfig {
  dungeonId: string;
  dungeonType: "demon_abyss";
  dailyLimit: number;
  durationSec: number;
  entryCost: { itemId: string; amount: number };
  freeTokensPerDay: number;
  waveIntervalSec: number;
  comboBonusThreshold: number;
  comboBonusMultiplier: number;
  strategies: { strategy: BattleStrategy; descKey: string }[];
}

export interface RedFlameConfig {
  dungeonId: string;
  dungeonType: "red_flame";
  openTimeRanges: { startHour: number; endHour: number }[];
  durationSec: number;
  minPlayers: number;
  maxPlayers: number;
  strategies: { strategy: RedFlameStrategy; descKey: string; cooldownSec: number }[];
  guardSpawnIntervalSec: number;
  guardKillBonusDurationSec: number;
}

export interface ElementTrialConfig {
  dungeonId: string;
  dungeonType: "element_trial";
  dailyLimit: number;
  difficulties: ElementTrialDifficulty[];
}

export interface ElementTrialDifficulty {
  difficulty: string;
  unlockCondition: { rebirth?: number; level?: number };
  monsterElementResist: number;
  recommendedElementLevel: number;
  gemDropLevel: [number, number];
}

export interface ElementTrialFloor {
  floorRange: [number, number];
  roomCount: number;
  monsterElements: string;
  monsterHpMultiplier: number;
  bossName: string;
  bossHpMultiplier: number;
  timeLimitSec: number;
  firstClearRewards: { itemId: string; amount: number }[];
}

export interface GuildAbyssConfig {
  dungeonId: string;
  dungeonType: "guild_abyss";
  weeklyLimit: number;
  guildLevelReq: number;
  dailyQiTarget: number;
  bossPhases: { hpPercent: number; resistSwitch: string }[];
  rewardCategories: { category: string; items: string[] }[];
}

export interface DungeonEnterRequest {
  meta: ApiRequestMeta;
  dungeonType: DungeonType;
  layer?: DungeonLayer;
  difficulty?: string;
}

export interface DungeonEnterResponse {
  runId: string;
  dungeonType: DungeonType;
  layer: DungeonLayer;
  durationSec: number;
  bossInfo: { bossId: string; name: string; level: number };
  availableStrategies?: string[];
}

export interface DungeonActionRequest {
  meta: ApiRequestMeta;
  runId: string;
  action: string;
  strategy?: string;
}

export interface DungeonActionResult {
  runId: string;
  phase: string;
  progress: number;
  comboCount: number;
  deaths: number;
  timeElapsedSec: number;
  events: DungeonEvent[];
}

export interface DungeonEvent {
  eventType: string;
  messageKey: string;
  data?: Record<string, unknown>;
}

export interface DungeonCompleteRequest {
  meta: ApiRequestMeta;
  runId: string;
}

export interface DungeonCompleteResponse {
  runId: string;
  grade: DungeonGrade;
  rewards: { itemId: string; amount: number; bindRule: "bound" | "unbound" }[];
  assetApplied: boolean;
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
  score: number;
  rank?: number;
}

export interface DungeonRewardRule {
  rewardType: "duration" | "combo" | "strategy" | "daily_active" | "high_layer";
  growthMethod: string;
  capControl: string;
}
