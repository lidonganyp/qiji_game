// server/runtime/cloudFunctionDispatch.ts
async function dispatchCloudFunction(service, event) {
  const action = event?.action;
  if (typeof action !== "string" || action.length === 0) {
    return {
      ok: false,
      errorCode: "ERR_UNKNOWN_ACTION",
      messageKey: "error.unknown_action"
    };
  }
  const handler = service[action];
  if (typeof handler !== "function") {
    return {
      ok: false,
      errorCode: "ERR_UNKNOWN_ACTION",
      messageKey: "error.unknown_action"
    };
  }
  return handler.call(service, event.data);
}

// shared/domain/skill.ts
function createSkillState() {
  return {
    skills: [],
    activeBuffs: [],
    cooldowns: {}
  };
}
function unlockSkill(state, config, nowMs) {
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
function canUpgradeSkill(state, config) {
  const skill = state.skills.find((s) => s.skillId === config.skillId);
  if (!skill) return false;
  return skill.level < config.maxLevel;
}
function getUpgradeCost(config, currentLevel) {
  const baseXiwei = config.skillType === "ultimate" ? 0 : 100 * (currentLevel + 1);
  const baseTongbi = config.skillType === "ultimate" ? 0 : 50 * (currentLevel + 1);
  const skillBooks = config.skillType === "dungeon" ? 1 : 0;
  return {
    xiwei: baseXiwei,
    tongbi: baseTongbi,
    skillBooks: skillBooks > 0 ? skillBooks : void 0
  };
}
function getSkillEffect(config, level) {
  const effect = {};
  for (const key of Object.keys(config.baseEffect)) {
    const base = config.baseEffect[key] ?? 0;
    const growth = config.perLevelGrowth[key] ?? 0;
    const value = base + growth * (level - 1);
    if (value !== 0) {
      effect[key] = value;
    }
  }
  return effect;
}
function checkTrigger(config, context, state, nowMs) {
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
function castSkill(config, state, context, nowMs) {
  const skill = state.skills.find((s) => s.skillId === config.skillId);
  if (!skill || skill.level <= 0) {
    return { state, effects: [] };
  }
  const level = skill.level;
  const effect = getSkillEffect(config, level);
  const effects = resolveEffects(config, effect, context);
  const newState = {
    ...state,
    cooldowns: {
      ...state.cooldowns,
      [config.skillId]: nowMs + config.cooldownSec * 1e3
    }
  };
  if (config.effectType === "survival" && effect.durationSec) {
    const buff = {
      buffId: `${config.skillId}_${nowMs}`,
      skillId: config.skillId,
      effect,
      startedAt: nowMs,
      expiresAt: nowMs + effect.durationSec * 1e3
    };
    newState.activeBuffs = [...state.activeBuffs, buff];
  }
  return { state: newState, effects };
}
function resolveEffects(config, effect, context) {
  const results = [];
  if (effect.damageMultiplier) {
    results.push({
      type: "direct_damage",
      value: effect.damageMultiplier,
      description: `\u9020\u6210 ${effect.damageMultiplier.toFixed(1)}x \u4F24\u5BB3`
    });
  }
  if (effect.extraDropCount) {
    results.push({
      type: "drop_enhance",
      value: effect.extraDropCount,
      description: `\u989D\u5916\u6389\u843D ${effect.extraDropCount} \u6B21`
    });
  }
  if (effect.shieldMultiplier) {
    results.push({
      type: "survival",
      value: effect.shieldMultiplier,
      description: `\u83B7\u5F97 ${effect.shieldMultiplier.toFixed(1)}x \u62A4\u76FE`
    });
  }
  if (effect.damageReduction) {
    results.push({
      type: "survival",
      value: effect.damageReduction,
      description: `\u51CF\u4F24 ${(effect.damageReduction * 100).toFixed(0)}%`
    });
  }
  if (effect.targetCount && effect.targetCount > 1) {
    results.push({
      type: "aoe_clear",
      value: effect.targetCount,
      description: `\u6E05\u573A ${effect.targetCount} \u53EA\u602A\u7269`
    });
  }
  return results;
}
function cleanupExpiredBuffs(state, nowMs) {
  const activeBuffs = state.activeBuffs.filter((b) => b.expiresAt > nowMs);
  if (activeBuffs.length === state.activeBuffs.length) return state;
  return { ...state, activeBuffs };
}

// server/cloudfunctions/skill/index.ts
var cloudFunction;
function getCloudFunction() {
  cloudFunction ??= new FakeSkillCloudFunction([]);
  return cloudFunction;
}
async function main(event) {
  return dispatchCloudFunction(getCloudFunction(), event);
}
var FakeSkillCloudFunction = class {
  constructor(records) {
    this.records = records;
  }
  records;
  skillStates = /* @__PURE__ */ new Map();
  setPlayerProgress(roleId, progress) {
    const player = this.ensurePlayer(roleId, progress.classId ?? "class_sword_001");
    player.classId = progress.classId ?? player.classId;
    player.level = progress.level ?? player.level;
    player.rebirth = progress.rebirth ?? player.rebirth;
  }
  list(request) {
    const roleId = request.meta.roleId;
    const player = this.ensurePlayer(roleId, "class_sword_001");
    const nowMs = request.meta.timestamp;
    this.autoUnlockSkills(player, nowMs);
    const state = cleanupExpiredBuffs(player.state, nowMs);
    const availableUpgrades = [];
    for (const skill of state.skills) {
      const config = this.findSkillConfig(skill.skillId);
      if (config && canUpgradeSkill(state, config)) {
        const cost = getUpgradeCost(config, skill.level);
        const nextEffect = getSkillEffect(config, skill.level + 1);
        availableUpgrades.push({
          skillId: skill.skillId,
          currentLevel: skill.level,
          maxLevel: config.maxLevel,
          cost,
          nextEffect
        });
      }
    }
    return {
      ok: true,
      data: {
        skills: state.skills,
        activeBuffs: state.activeBuffs,
        availableUpgrades
      }
    };
  }
  upgrade(request) {
    try {
      const roleId = request.meta.roleId;
      const player = this.ensurePlayer(roleId, "class_sword_001");
      const config = this.findSkillConfig(request.skillId);
      if (!config) {
        return { ok: false, errorCode: "ERR_SKILL_NOT_FOUND", messageKey: "error.skill_not_found" };
      }
      const skill = player.state.skills.find((s) => s.skillId === request.skillId);
      if (!skill) {
        return { ok: false, errorCode: "ERR_SKILL_NOT_UNLOCKED", messageKey: "error.skill_not_unlocked" };
      }
      if (!canUpgradeSkill(player.state, config)) {
        return { ok: false, errorCode: "ERR_SKILL_MAX_LEVEL", messageKey: "error.skill_max_level" };
      }
      const cost = getUpgradeCost(config, skill.level);
      skill.level += 1;
      const newEffect = getSkillEffect(config, skill.level);
      return {
        ok: true,
        data: {
          skill: { ...skill },
          newEffect,
          cost
        }
      };
    } catch (err) {
      return { ok: false, errorCode: "ERR_INTERNAL", messageKey: "error.internal" };
    }
  }
  cast(request) {
    try {
      const roleId = request.meta.roleId;
      const player = this.ensurePlayer(roleId, "class_sword_001");
      const nowMs = request.meta.timestamp;
      const config = this.findSkillConfig(request.skillId);
      if (!config) {
        return { ok: false, errorCode: "ERR_SKILL_NOT_FOUND", messageKey: "error.skill_not_found" };
      }
      this.autoUnlockSkills(player, nowMs);
      const skill = player.state.skills.find((s) => s.skillId === request.skillId);
      if (!skill) {
        return { ok: false, errorCode: "ERR_SKILL_NOT_UNLOCKED", messageKey: "error.skill_not_unlocked" };
      }
      if (!checkTrigger(config, request.context, player.state, nowMs)) {
        return {
          ok: true,
          data: { cast: false, effects: [] }
        };
      }
      const result = castSkill(config, player.state, request.context, nowMs);
      player.state = result.state;
      return {
        ok: true,
        data: { cast: true, effects: result.effects }
      };
    } catch (err) {
      return { ok: false, errorCode: "ERR_INTERNAL", messageKey: "error.internal" };
    }
  }
  ensurePlayer(roleId, classId) {
    if (!this.skillStates.has(roleId)) {
      this.skillStates.set(roleId, {
        state: createSkillState(),
        classId,
        level: 1,
        rebirth: 0
      });
    }
    return this.skillStates.get(roleId);
  }
  autoUnlockSkills(player, nowMs) {
    const classSkills = this.records.filter(
      (r) => r.table === "skill_config" && r.classId === player.classId
    );
    for (const config of classSkills) {
      const alreadyUnlocked = player.state.skills.some((s) => s.skillId === config.skillId);
      if (alreadyUnlocked) continue;
      let shouldUnlock = false;
      switch (config.unlockCondition) {
        case "initial":
          shouldUnlock = true;
          break;
        case "level":
          shouldUnlock = player.level >= config.unlockValue;
          break;
        case "rebirth":
          shouldUnlock = player.rebirth >= config.unlockValue;
          break;
      }
      if (shouldUnlock) {
        player.state = unlockSkill(player.state, config, nowMs);
      }
    }
  }
  findSkillConfig(skillId) {
    return this.records.find(
      (r) => r.table === "skill_config" && r.skillId === skillId
    );
  }
};
export {
  FakeSkillCloudFunction,
  main
};
