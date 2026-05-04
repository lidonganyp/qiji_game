import type {
  SkillConfig,
  SkillState,
  PlayerSkill,
  ActiveBuff,
  SkillCastContext,
  SkillCastEffect,
  SkillEffectValue,
  SkillUpgradeCost
} from "../types/skill.types.js";

export function createSkillState(): SkillState {
  return {
    skills: [],
    activeBuffs: [],
    cooldowns: {}
  };
}

export function unlockSkill(
  state: SkillState,
  config: SkillConfig,
  nowMs: number
): SkillState {
  if (state.skills.some((s) => s.skillId === config.skillId)) {
    return state;
  }

  return {
    ...state,
    skills: [
      ...state.skills,
      { skillId: config.skillId, level: 1, unlockedAt: nowMs }
    ]
  };
}

export function canUpgradeSkill(
  state: SkillState,
  config: SkillConfig
): boolean {
  const skill = state.skills.find((s) => s.skillId === config.skillId);
  if (!skill) return false;
  return skill.level < config.maxLevel;
}

export function getUpgradeCost(
  config: SkillConfig,
  currentLevel: number
): SkillUpgradeCost {
  const baseXiwei = config.skillType === "ultimate" ? 0 : 100 * (currentLevel + 1);
  const baseTongbi = config.skillType === "ultimate" ? 0 : 50 * (currentLevel + 1);
  const skillBooks = config.skillType === "dungeon" ? 1 : 0;

  return {
    xiwei: baseXiwei,
    tongbi: baseTongbi,
    skillBooks: skillBooks > 0 ? skillBooks : undefined
  };
}

export function getSkillEffect(
  config: SkillConfig,
  level: number
): SkillEffectValue {
  const effect: SkillEffectValue = {};

  for (const key of Object.keys(config.baseEffect) as (keyof SkillEffectValue)[]) {
    const base = config.baseEffect[key] ?? 0;
    const growth = config.perLevelGrowth[key] ?? 0;
    const value = base + growth * (level - 1);
    if (value !== 0) {
      (effect as Record<string, number>)[key] = value;
    }
  }

  return effect;
}

export function checkTrigger(
  config: SkillConfig,
  context: SkillCastContext,
  state: SkillState,
  nowMs: number
): boolean {
  const cooldownEnd = state.cooldowns[config.skillId] ?? 0;
  if (nowMs < cooldownEnd) return false;

  const cond = config.triggerCondition;

  switch (cond.type) {
    case "combo_threshold":
      return context.comboCount >= (cond.value ?? 10);
    case "boss_phase":
      return context.bossHpPercent <= (cond.value ?? 30);
    case "hp_threshold":
      return context.playerHpPercent <= (cond.value ?? 35);
    case "qi_threshold":
      return context.playerQiPercent >= (cond.value ?? 60);
    case "manual":
      return true;
    case "passive":
      return true;
    default:
      return false;
  }
}

export function castSkill(
  config: SkillConfig,
  state: SkillState,
  context: SkillCastContext,
  nowMs: number
): { state: SkillState; effects: SkillCastEffect[] } {
  const skill = state.skills.find((s) => s.skillId === config.skillId);
  if (!skill || skill.level <= 0) {
    return { state, effects: [] };
  }

  const level = skill.level;
  const effect = getSkillEffect(config, level);
  const effects = resolveEffects(config, effect, context);

  const newState: SkillState = {
    ...state,
    cooldowns: {
      ...state.cooldowns,
      [config.skillId]: nowMs + config.cooldownSec * 1000
    }
  };

  if (config.effectType === "survival" && effect.durationSec) {
    const buff: ActiveBuff = {
      buffId: `${config.skillId}_${nowMs}`,
      skillId: config.skillId,
      effect,
      startedAt: nowMs,
      expiresAt: nowMs + effect.durationSec * 1000
    };
    newState.activeBuffs = [...state.activeBuffs, buff];
  }

  return { state: newState, effects };
}

function resolveEffects(
  config: SkillConfig,
  effect: SkillEffectValue,
  context: SkillCastContext
): SkillCastEffect[] {
  const results: SkillCastEffect[] = [];

  if (effect.damageMultiplier) {
    results.push({
      type: "direct_damage",
      value: effect.damageMultiplier,
      description: `造成 ${effect.damageMultiplier.toFixed(1)}x 伤害`
    });
  }

  if (effect.extraDropCount) {
    results.push({
      type: "drop_enhance",
      value: effect.extraDropCount,
      description: `额外掉落 ${effect.extraDropCount} 次`
    });
  }

  if (effect.shieldMultiplier) {
    results.push({
      type: "survival",
      value: effect.shieldMultiplier,
      description: `获得 ${effect.shieldMultiplier.toFixed(1)}x 护盾`
    });
  }

  if (effect.damageReduction) {
    results.push({
      type: "survival",
      value: effect.damageReduction,
      description: `减伤 ${(effect.damageReduction * 100).toFixed(0)}%`
    });
  }

  if (effect.targetCount && effect.targetCount > 1) {
    results.push({
      type: "aoe_clear",
      value: effect.targetCount,
      description: `清场 ${effect.targetCount} 只怪物`
    });
  }

  return results;
}

export function cleanupExpiredBuffs(state: SkillState, nowMs: number): SkillState {
  const activeBuffs = state.activeBuffs.filter((b) => b.expiresAt > nowMs);
  if (activeBuffs.length === state.activeBuffs.length) return state;
  return { ...state, activeBuffs };
}

export function getActiveBuffEffects(state: SkillState, nowMs: number): SkillEffectValue {
  const merged: Record<string, number> = {};

  for (const buff of state.activeBuffs) {
    if (buff.expiresAt <= nowMs) continue;
    for (const key of Object.keys(buff.effect) as (keyof SkillEffectValue)[]) {
      const val = buff.effect[key] ?? 0;
      merged[key] = (merged[key] ?? 0) + val;
    }
  }

  return merged as SkillEffectValue;
}
