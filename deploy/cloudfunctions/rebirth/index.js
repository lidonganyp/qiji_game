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

// shared/domain/random.ts
function hashSeed(input) {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
function deterministicUnit(seed) {
  return hashSeed(seed) / 4294967296;
}

// shared/domain/rebirth.ts
function createRebirthState() {
  return {
    rebirthLevel: 0,
    totalAttrBonus: 0,
    comboLimit: 10,
    expMultiplier: 1,
    unlockedMaps: ["M01"]
  };
}
function canRebirth(state, definition, playerLevel, hasEquipRequirement) {
  const missing = [];
  if (state.rebirthLevel + 1 !== definition.rebirthLevel) {
    missing.push("invalid_rebirth_level");
  }
  if (playerLevel < definition.levelRequirement) {
    missing.push(`level_requirement: need ${definition.levelRequirement}, have ${playerLevel}`);
  }
  if (!hasEquipRequirement) {
    missing.push(`equip_requirement: ${definition.equipRequirement}`);
  }
  return { can: missing.length === 0, missing };
}
function attemptRebirth(state, definition, useProtectionCharm, seed) {
  const effectiveRate = useProtectionCharm ? 1 : definition.successRate;
  const success = deterministicUnit(seed) < effectiveRate;
  if (!success) {
    return { success: false, newState: state };
  }
  const newState = {
    rebirthLevel: definition.rebirthLevel,
    totalAttrBonus: state.totalAttrBonus + definition.attrBonus,
    comboLimit: definition.comboLimit,
    expMultiplier: definition.expMultiplier,
    unlockedMaps: [.../* @__PURE__ */ new Set([...state.unlockedMaps, ...definition.unlockMaps])]
  };
  return { success: true, newState };
}

// server/cloudfunctions/rebirth/index.ts
var cloudFunction;
function getCloudFunction() {
  cloudFunction ??= new FakeRebirthCloudFunction([]);
  return cloudFunction;
}
async function main(event) {
  return dispatchCloudFunction(getCloudFunction(), event);
}
var FakeRebirthCloudFunction = class {
  constructor(records) {
    this.records = records;
  }
  records;
  rebirthStates = /* @__PURE__ */ new Map();
  playerLevels = /* @__PURE__ */ new Map();
  setPlayerLevel(roleId, level) {
    this.playerLevels.set(roleId, level);
  }
  info(request) {
    const roleId = request.meta.roleId;
    const state = this.ensureState(roleId);
    const playerLevel = this.playerLevels.get(roleId) ?? 1;
    const nextDef = this.getNextRebirth(state.rebirthLevel);
    let canRebirthResult = { can: false, missing: ["no_next_rebirth"] };
    if (nextDef) {
      canRebirthResult = canRebirth(state, nextDef, playerLevel, true);
    }
    return {
      ok: true,
      data: {
        current: state,
        nextRebirth: nextDef,
        canRebirth: canRebirthResult.can,
        missingRequirements: canRebirthResult.missing
      }
    };
  }
  attempt(request) {
    try {
      const roleId = request.meta.roleId;
      const state = this.ensureState(roleId);
      const playerLevel = this.playerLevels.get(roleId) ?? 1;
      const nextDef = this.getNextRebirth(state.rebirthLevel);
      if (!nextDef) {
        return { ok: false, errorCode: "ERR_NO_NEXT_REBIRTH", messageKey: "error.no_next_rebirth" };
      }
      const check = canRebirth(state, nextDef, playerLevel, true);
      if (!check.can) {
        return { ok: false, errorCode: "ERR_REBIRTH_REQUIREMENTS", messageKey: "error.rebirth_requirements" };
      }
      const seed = `${request.meta.configVersion}:rebirth:${roleId}:${nextDef.rebirthLevel}`;
      const result = attemptRebirth(state, nextDef, request.useProtectionCharm, seed);
      if (!result.success) {
        return {
          ok: true,
          data: {
            success: false,
            previousLevel: state.rebirthLevel,
            newLevel: state.rebirthLevel,
            attrBonusGained: 0,
            newComboLimit: state.comboLimit,
            unlockedMaps: [],
            newExpMultiplier: state.expMultiplier
          }
        };
      }
      this.rebirthStates.set(roleId, result.newState);
      this.playerLevels.set(roleId, 1);
      return {
        ok: true,
        data: {
          success: true,
          previousLevel: state.rebirthLevel,
          newLevel: result.newState.rebirthLevel,
          attrBonusGained: nextDef.attrBonus,
          newComboLimit: result.newState.comboLimit,
          unlockedMaps: nextDef.unlockMaps,
          newExpMultiplier: result.newState.expMultiplier
        }
      };
    } catch (err) {
      return { ok: false, errorCode: "ERR_INTERNAL", messageKey: "error.internal" };
    }
  }
  ensureState(roleId) {
    if (!this.rebirthStates.has(roleId)) {
      this.rebirthStates.set(roleId, createRebirthState());
    }
    return this.rebirthStates.get(roleId);
  }
  getNextRebirth(currentLevel) {
    const config = this.records.find(
      (r) => r.table === "rebirth_config" && r.rebirthLevel === currentLevel + 1
    );
    if (!config) return null;
    return {
      rebirthLevel: config.rebirthLevel,
      name: config.name,
      levelRequirement: config.levelRequirement,
      equipRequirement: config.equipRequirement,
      pillCost: config.pillCost,
      attrBonus: config.attrBonus,
      comboLimit: config.comboLimit,
      unlockMaps: config.unlockMaps,
      successRate: config.successRate,
      expMultiplier: config.expMultiplier
    };
  }
};
export {
  FakeRebirthCloudFunction,
  main
};
