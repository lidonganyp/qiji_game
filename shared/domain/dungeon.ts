import type { DungeonGrade, DungeonLayer } from "../types/dungeon.types.js";

export interface DungeonScoreInput {
  timeElapsedSec: number;
  maxTimeSec: number;
  deaths: number;
  comboPeak: number;
  comboThreshold: number;
  layer: DungeonLayer;
}

export interface DungeonScoreResult {
  grade: DungeonGrade;
  score: number;
  breakdown: {
    timeScore: number;
    deathPenalty: number;
    comboScore: number;
    layerBonus: number;
  };
}

const LAYER_BONUS: Record<DungeonLayer, number> = {
  I: 0,
  II: 5,
  III: 10,
  IV: 20,
  V: 35,
  VI: 55,
  VII: 80
};

export function calculateDungeonScore(input: DungeonScoreInput): DungeonScoreResult {
  const timeRatio = Math.max(0, 1 - input.timeElapsedSec / input.maxTimeSec);
  const timeScore = Math.floor(timeRatio * 50);

  const deathPenalty = input.deaths * 10;

  const comboRatio = Math.min(1, input.comboPeak / input.comboThreshold);
  const comboScore = Math.floor(comboRatio * 30);

  const layerBonus = LAYER_BONUS[input.layer] ?? 0;

  const totalScore = Math.max(0, timeScore - deathPenalty + comboScore + layerBonus);

  let grade: DungeonGrade;
  if (totalScore >= 90) grade = "S";
  else if (totalScore >= 70) grade = "A";
  else if (totalScore >= 50) grade = "B";
  else grade = "C";

  return {
    grade,
    score: totalScore,
    breakdown: {
      timeScore,
      deathPenalty,
      comboScore,
      layerBonus
    }
  };
}

export interface BloodShadowGradeInput {
  timeElapsedSec: number;
  deaths: number;
  comboPeak: number;
}

export interface BloodShadowGradeRule {
  grade: DungeonGrade;
  timeThresholdSec: number;
  maxDeaths: number;
  minComboPeak: number;
}

export function calculateBloodShadowGrade(
  input: BloodShadowGradeInput,
  rules: readonly BloodShadowGradeRule[]
): DungeonGrade {
  const sorted = [...rules].sort((a, b) => {
    const gradeOrder: Record<DungeonGrade, number> = { S: 0, A: 1, B: 2, C: 3 };
    return gradeOrder[a.grade] - gradeOrder[b.grade];
  });

  for (const rule of sorted) {
    if (
      input.timeElapsedSec <= rule.timeThresholdSec &&
      input.deaths <= rule.maxDeaths &&
      input.comboPeak >= rule.minComboPeak
    ) {
      return rule.grade;
    }
  }

  return "C";
}

export interface DemonAbyssWaveInput {
  waveCount: number;
  comboCount: number;
  comboBonusThreshold: number;
  comboBonusMultiplier: number;
  baseExpPerWave: number;
  baseGoldPerWave: number;
}

export interface DemonAbyssWaveResult {
  totalExp: number;
  totalGold: number;
  bonusTriggered: boolean;
  bonusMultiplier: number;
}

export function calculateDemonAbyssRewards(
  input: DemonAbyssWaveInput
): DemonAbyssWaveResult {
  let totalExp = 0;
  let totalGold = 0;
  let bonusTriggered = false;
  let bonusMultiplier = 1;

  for (let wave = 1; wave <= input.waveCount; wave++) {
    const waveMultiplier = 1 + (wave - 1) * 0.05;
    let exp = Math.floor(input.baseExpPerWave * waveMultiplier);
    let gold = Math.floor(input.baseGoldPerWave * waveMultiplier);

    if (input.comboCount >= input.comboBonusThreshold) {
      exp = Math.floor(exp * input.comboBonusMultiplier);
      gold = Math.floor(gold * input.comboBonusMultiplier);
      bonusTriggered = true;
      bonusMultiplier = input.comboBonusMultiplier;
    }

    totalExp += exp;
    totalGold += gold;
  }

  return { totalExp, totalGold, bonusTriggered, bonusMultiplier };
}

export interface RedFlameScoreInput {
  kills: number;
  assists: number;
  deaths: number;
  survivalSec: number;
  maxDurationSec: number;
  comboPeak: number;
  guardKills: number;
}

export interface RedFlameScoreResult {
  score: number;
  breakdown: {
    killScore: number;
    assistScore: number;
    deathPenalty: number;
    survivalScore: number;
    comboScore: number;
    guardBonus: number;
  };
}

export function calculateRedFlameScore(input: RedFlameScoreInput): RedFlameScoreResult {
  const killScore = input.kills * 10;
  const assistScore = input.assists * 5;
  const deathPenalty = input.deaths * 5;
  const survivalRatio = input.survivalSec / input.maxDurationSec;
  const survivalScore = Math.floor(survivalRatio * 20);
  const comboScore = Math.floor(Math.min(input.comboPeak, 50) * 0.4);
  const guardBonus = input.guardKills * 15;

  const totalScore = Math.max(
    0,
    killScore + assistScore - deathPenalty + survivalScore + comboScore + guardBonus
  );

  return {
    score: totalScore,
    breakdown: {
      killScore,
      assistScore,
      deathPenalty,
      survivalScore,
      comboScore,
      guardBonus
    }
  };
}

export interface ElementTrialDamageInput {
  baseDamage: number;
  playerElementLevel: number;
  recommendedElementLevel: number;
  monsterElementResist: number;
  isWeaknessElement: boolean;
}

export function calculateElementTrialDamage(
  input: ElementTrialDamageInput
): number {
  const levelDiff = input.playerElementLevel - input.recommendedElementLevel;
  const levelMultiplier = 1 + Math.max(-0.5, Math.min(0.5, levelDiff * 0.1));

  const resistMultiplier = 1 - input.monsterElementResist;

  const weaknessMultiplier = input.isWeaknessElement ? 1.5 : 1.0;

  return Math.floor(input.baseDamage * levelMultiplier * resistMultiplier * weaknessMultiplier);
}

export function getDungeonLayerByLevel(
  level: number,
  rebirth: number
): DungeonLayer {
  const effectiveLevel = level + rebirth * 200;

  if (effectiveLevel >= 450) return "VII";
  if (effectiveLevel >= 320) return "VI";
  if (effectiveLevel >= 230) return "V";
  if (effectiveLevel >= 150) return "IV";
  if (effectiveLevel >= 100) return "III";
  if (effectiveLevel >= 60) return "II";
  return "I";
}

export function getLayerRewardDecay(
  playerLayer: DungeonLayer,
  targetLayer: DungeonLayer
): number {
  const layerOrder: DungeonLayer[] = ["I", "II", "III", "IV", "V", "VI", "VII"];
  const playerIndex = layerOrder.indexOf(playerLayer);
  const targetIndex = layerOrder.indexOf(targetLayer);

  if (playerIndex <= targetIndex) return 1.0;

  const diff = playerIndex - targetIndex;
  return Math.max(0.1, 1 - diff * 0.3);
}
