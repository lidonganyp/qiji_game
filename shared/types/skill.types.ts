import type { ApiRequestMeta } from "./api.types.js";

export type SkillType = "basic_trigger" | "passive" | "active" | "dungeon" | "ultimate";
export type SkillEffectType =
  | "direct_damage"
  | "aoe_clear"
  | "drop_enhance"
  | "survival"
  | "element_control"
  | "growth_passive";
export type SkillUnlockCondition = "initial" | "level" | "rebirth" | "quest";

export interface SkillConfig {
  skillId: string;
  classId: string;
  name: string;
  skillType: SkillType;
  effectType: SkillEffectType;
  unlockCondition: SkillUnlockCondition;
  unlockValue: number;
  maxLevel: number;
  baseEffect: SkillEffectValue;
  perLevelGrowth: SkillEffectValue;
  cooldownSec: number;
  triggerCondition: SkillTriggerCondition;
  descriptionKey: string;
}

export interface SkillEffectValue {
  damageMultiplier?: number;
  extraDropCount?: number;
  dropQualityWeight?: number;
  shieldMultiplier?: number;
  damageReduction?: number;
  attackSpeedMod?: number;
  critRateMod?: number;
  hpMod?: number;
  qiMod?: number;
  expMod?: number;
  goldMod?: number;
  elementDamageMod?: number;
  durationSec?: number;
  targetCount?: number;
}

export interface SkillTriggerCondition {
  type: "combo_threshold" | "boss_phase" | "hp_threshold" | "qi_threshold" | "manual" | "passive";
  value?: number;
}

export interface PlayerSkill {
  skillId: string;
  level: number;
  unlockedAt: number;
}

export interface SkillState {
  skills: PlayerSkill[];
  activeBuffs: ActiveBuff[];
  cooldowns: Record<string, number>;
}

export interface ActiveBuff {
  buffId: string;
  skillId: string;
  effect: SkillEffectValue;
  startedAt: number;
  expiresAt: number;
}

export interface SkillListRequest {
  meta: ApiRequestMeta;
}

export interface SkillListResponse {
  skills: PlayerSkill[];
  activeBuffs: ActiveBuff[];
  availableUpgrades: SkillUpgradeInfo[];
}

export interface SkillUpgradeInfo {
  skillId: string;
  currentLevel: number;
  maxLevel: number;
  cost: SkillUpgradeCost;
  nextEffect: SkillEffectValue;
}

export interface SkillUpgradeCost {
  xiwei: number;
  tongbi: number;
  skillBooks?: number;
}

export interface SkillUpgradeRequest {
  meta: ApiRequestMeta;
  skillId: string;
}

export interface SkillUpgradeResponse {
  skill: PlayerSkill;
  newEffect: SkillEffectValue;
  cost: SkillUpgradeCost;
}

export interface SkillCastRequest {
  meta: ApiRequestMeta;
  skillId: string;
  context: SkillCastContext;
}

export interface SkillCastContext {
  comboCount: number;
  bossHpPercent: number;
  playerHpPercent: number;
  playerQiPercent: number;
  isDungeon: boolean;
}

export interface SkillCastResponse {
  cast: boolean;
  effects: SkillCastEffect[];
}

export interface SkillCastEffect {
  type: SkillEffectType;
  value: number;
  description: string;
}
