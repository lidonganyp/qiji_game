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

// shared/domain/qi.ts
function createQiState(maxQi, qiRegenPerSec) {
  return {
    currentQi: maxQi,
    maxQi,
    qiRegenPerSec,
    qiRegenBonus: 0,
    qiEfficiency: 1
  };
}
var DEFAULT_SKILL_QI_COSTS = [
  { skillId: "sword_duanyue", baseQiCost: 15, qiCostPerLevel: 2 },
  { skillId: "sword_soulpierce", baseQiCost: 40, qiCostPerLevel: 5 },
  { skillId: "sword_thunder", baseQiCost: 25, qiCostPerLevel: 3 },
  { skillId: "sword_wargod", baseQiCost: 100, qiCostPerLevel: 0 },
  { skillId: "mage_fireball", baseQiCost: 12, qiCostPerLevel: 2 },
  { skillId: "mage_iceshield", baseQiCost: 35, qiCostPerLevel: 4 },
  { skillId: "mage_meteor", baseQiCost: 50, qiCostPerLevel: 6 },
  { skillId: "mage_doomstar", baseQiCost: 120, qiCostPerLevel: 0 },
  { skillId: "archer_multishot", baseQiCost: 10, qiCostPerLevel: 1 },
  { skillId: "archer_icearrow", baseQiCost: 30, qiCostPerLevel: 3 },
  { skillId: "archer_starshot", baseQiCost: 20, qiCostPerLevel: 2 },
  { skillId: "archer_featherstorm", baseQiCost: 110, qiCostPerLevel: 0 },
  { skillId: "hybrid_dualform", baseQiCost: 60, qiCostPerLevel: 0 },
  { skillId: "hybrid_flameblade", baseQiCost: 25, qiCostPerLevel: 3 },
  { skillId: "hybrid_thunderfield", baseQiCost: 45, qiCostPerLevel: 5 },
  { skillId: "hybrid_unity", baseQiCost: 150, qiCostPerLevel: 0 }
];
function getSkillQiCost(skillId, skillLevel) {
  const costDef = DEFAULT_SKILL_QI_COSTS.find((c) => c.skillId === skillId);
  if (!costDef) return 0;
  return Math.floor(costDef.baseQiCost + costDef.qiCostPerLevel * (skillLevel - 1));
}
function canAffordQi(state, cost) {
  const effectiveCost = Math.ceil(cost / state.qiEfficiency);
  return state.currentQi >= effectiveCost;
}
function consumeQi(state, cost) {
  const effectiveCost = Math.ceil(cost / state.qiEfficiency);
  if (state.currentQi < effectiveCost) return state;
  return {
    ...state,
    currentQi: Math.max(0, state.currentQi - effectiveCost)
  };
}
function regenQi(state, elapsedSec) {
  if (!Number.isFinite(elapsedSec) || elapsedSec <= 0) {
    return state;
  }
  const totalRegen = (state.qiRegenPerSec + state.qiRegenBonus) * elapsedSec;
  const newQi = Math.min(state.maxQi, state.currentQi + totalRegen);
  return {
    ...state,
    currentQi: Math.floor(newQi)
  };
}

// server/cloudfunctions/qi/index.ts
var cloudFunction;
function getCloudFunction() {
  cloudFunction ??= new FakeQiCloudFunction();
  return cloudFunction;
}
async function main(event) {
  return dispatchCloudFunction(getCloudFunction(), event);
}
var FakeQiCloudFunction = class {
  qiStates = /* @__PURE__ */ new Map();
  consumeRequests = /* @__PURE__ */ new Map();
  info(request) {
    const roleId = request.meta.roleId;
    const state = this.ensureState(roleId);
    return {
      ok: true,
      data: {
        state,
        skillCosts: DEFAULT_SKILL_QI_COSTS
      }
    };
  }
  consume(request) {
    const roleId = request.meta.roleId;
    const requestKey = `${roleId}:${request.meta.requestId}:qi-consume`;
    const existing = this.consumeRequests.get(requestKey);
    if (existing) {
      if (existing.skillId !== request.skillId || existing.skillLevel !== request.skillLevel) {
        return { ok: false, errorCode: "ERR_QI_IDEMPOTENCY_CONFLICT", messageKey: "error.qi_idempotency_conflict" };
      }
      return { ok: true, data: { ...existing.response } };
    }
    if (!Number.isInteger(request.skillLevel) || request.skillLevel <= 0) {
      return { ok: false, errorCode: "ERR_INVALID_SKILL_LEVEL", messageKey: "error.invalid_skill_level" };
    }
    const state = this.ensureState(roleId);
    const cost = getSkillQiCost(request.skillId, request.skillLevel);
    if (cost <= 0) {
      return { ok: false, errorCode: "ERR_SKILL_NOT_FOUND", messageKey: "error.skill_not_found" };
    }
    if (!canAffordQi(state, cost)) {
      return { ok: false, errorCode: "ERR_INSUFFICIENT_QI", messageKey: "error.insufficient_qi" };
    }
    const qiBefore = state.currentQi;
    const newState = consumeQi(state, cost);
    this.qiStates.set(roleId, newState);
    const response = {
      success: true,
      qiBefore,
      qiAfter: newState.currentQi,
      actualCost: qiBefore - newState.currentQi
    };
    this.consumeRequests.set(requestKey, { skillId: request.skillId, skillLevel: request.skillLevel, response });
    return {
      ok: true,
      data: { ...response }
    };
  }
  regen(request) {
    const roleId = request.meta.roleId;
    const state = this.ensureState(roleId);
    const qiBefore = state.currentQi;
    const newState = regenQi(state, request.elapsedSec);
    this.qiStates.set(roleId, newState);
    return {
      ok: true,
      data: {
        qiBefore,
        qiAfter: newState.currentQi,
        regenAmount: newState.currentQi - qiBefore
      }
    };
  }
  ensureState(roleId) {
    if (!this.qiStates.has(roleId)) {
      this.qiStates.set(roleId, createQiState(150, 2));
    }
    return this.qiStates.get(roleId);
  }
};
export {
  FakeQiCloudFunction,
  main
};
