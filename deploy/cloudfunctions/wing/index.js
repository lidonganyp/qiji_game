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

// shared/domain/wing.ts
var WING_DEFINITIONS = [
  { wingId: "wing_sword_1", name: "\u7384\u94C1\u4E4B\u7FFC", stage: 1, quality: "blue", classReq: "sword", damageReduction: 0.05, damageBonus: 0.03, chopEfficiency: 0.03, critRate: 0, hpBonus: 500 },
  { wingId: "wing_sword_2", name: "\u9F99\u9CDE\u7FFC", stage: 2, quality: "purple", classReq: "sword", damageReduction: 0.1, damageBonus: 0.06, chopEfficiency: 0.05, critRate: 0.03, hpBonus: 1200 },
  { wingId: "wing_sword_3", name: "\u9F99\u9B42\u5723\u7FFC", stage: 3, quality: "orange", classReq: "sword", damageReduction: 0.15, damageBonus: 0.1, chopEfficiency: 0.08, critRate: 0.05, hpBonus: 2500 },
  { wingId: "wing_sword_4", name: "\u4E0D\u706D\u6218\u7FFC", stage: 4, quality: "orange_plus", classReq: "sword", damageReduction: 0.22, damageBonus: 0.15, chopEfficiency: 0.12, critRate: 0.08, hpBonus: 5e3 },
  { wingId: "wing_mage_1", name: "\u7075\u98CE\u4E4B\u7FFC", stage: 1, quality: "blue", classReq: "mage", damageReduction: 0.05, damageBonus: 0.03, chopEfficiency: 0.03, critRate: 0, hpBonus: 500 },
  { wingId: "wing_mage_2", name: "\u6697\u6676\u7FFC", stage: 2, quality: "purple", classReq: "mage", damageReduction: 0.1, damageBonus: 0.06, chopEfficiency: 0.05, critRate: 0.03, hpBonus: 1200 },
  { wingId: "wing_mage_3", name: "\u6DF7\u6C8C\u9B54\u7FFC", stage: 3, quality: "orange", classReq: "mage", damageReduction: 0.15, damageBonus: 0.1, chopEfficiency: 0.08, critRate: 0.05, hpBonus: 2500 },
  { wingId: "wing_mage_4", name: "\u6DF1\u6E0A\u9B54\u7FFC", stage: 4, quality: "orange_plus", classReq: "mage", damageReduction: 0.22, damageBonus: 0.15, chopEfficiency: 0.12, critRate: 0.08, hpBonus: 5e3 },
  { wingId: "wing_archer_1", name: "\u7075\u5DE7\u4E4B\u7FFC", stage: 1, quality: "blue", classReq: "archer", damageReduction: 0.05, damageBonus: 0.03, chopEfficiency: 0.03, critRate: 0, hpBonus: 500 },
  { wingId: "wing_archer_2", name: "\u98CE\u4E4B\u7FFC", stage: 2, quality: "purple", classReq: "archer", damageReduction: 0.1, damageBonus: 0.06, chopEfficiency: 0.05, critRate: 0.03, hpBonus: 1200 },
  { wingId: "wing_archer_3", name: "\u7BAD\u7075\u5723\u7FFC", stage: 3, quality: "orange", classReq: "archer", damageReduction: 0.15, damageBonus: 0.1, chopEfficiency: 0.08, critRate: 0.05, hpBonus: 2500 },
  { wingId: "wing_archer_4", name: "\u82CD\u7A79\u4E4B\u7FFC", stage: 4, quality: "orange_plus", classReq: "archer", damageReduction: 0.22, damageBonus: 0.15, chopEfficiency: 0.12, critRate: 0.08, hpBonus: 5e3 },
  { wingId: "wing_hybrid_1", name: "\u53CC\u76F8\u8F7B\u7FFC", stage: 1, quality: "blue", classReq: "hybrid", damageReduction: 0.05, damageBonus: 0.03, chopEfficiency: 0.03, critRate: 0, hpBonus: 500 },
  { wingId: "wing_hybrid_2", name: "\u6DF7\u5143\u7FFC", stage: 2, quality: "purple", classReq: "hybrid", damageReduction: 0.1, damageBonus: 0.06, chopEfficiency: 0.05, critRate: 0.03, hpBonus: 1200 },
  { wingId: "wing_hybrid_3", name: "\u53CC\u751F\u4E4B\u7FFC", stage: 3, quality: "orange", classReq: "hybrid", damageReduction: 0.15, damageBonus: 0.1, chopEfficiency: 0.08, critRate: 0.05, hpBonus: 2500 },
  { wingId: "wing_hybrid_4", name: "\u6DF7\u6C8C\u53CC\u751F\u7FFC", stage: 4, quality: "orange_plus", classReq: "hybrid", damageReduction: 0.22, damageBonus: 0.15, chopEfficiency: 0.12, critRate: 0.08, hpBonus: 5e3 }
];
var WING_UPGRADE_RULES = [
  { fromStage: 1, toStage: 2, featherCost: 50, goldCost: 5e4, successRate: 1, blessPerFail: 0 },
  { fromStage: 2, toStage: 3, featherCost: 120, goldCost: 15e4, successRate: 0.8, blessPerFail: 0 },
  { fromStage: 3, toStage: 4, featherCost: 300, goldCost: 5e5, successRate: 0.5, blessPerFail: 20 }
];
function createWingState() {
  return { wingId: null, stage: 1, blessValue: 0, equipped: false };
}
function getWingDefinition(wingId) {
  return WING_DEFINITIONS.find((w) => w.wingId === wingId);
}
function getWingsForClass(classReq) {
  return WING_DEFINITIONS.filter((w) => w.classReq === classReq);
}
function getUpgradeRule(fromStage) {
  return WING_UPGRADE_RULES.find((r) => r.fromStage === fromStage);
}
function attemptWingUpgrade(state, currentWingId, seed) {
  if (state.wingId !== currentWingId) {
    return { success: false, newStage: state.stage, newBlessValue: state.blessValue, featherConsumed: 0, goldConsumed: 0 };
  }
  const rule = getUpgradeRule(state.stage);
  if (!rule) {
    return { success: false, newStage: state.stage, newBlessValue: state.blessValue, featherConsumed: 0, goldConsumed: 0 };
  }
  if (state.blessValue >= 100) {
    const nextStage = rule.toStage;
    const nextWing = WING_DEFINITIONS.find(
      (w) => w.classReq === getWingDefinition(currentWingId)?.classReq && w.stage === nextStage
    );
    return {
      success: true,
      newStage: nextStage,
      newBlessValue: 0,
      featherConsumed: rule.featherCost,
      goldConsumed: rule.goldCost
    };
  }
  const roll = seed % 100;
  const threshold = Math.floor(rule.successRate * 100);
  if (roll < threshold) {
    const nextStage = rule.toStage;
    return {
      success: true,
      newStage: nextStage,
      newBlessValue: 0,
      featherConsumed: rule.featherCost,
      goldConsumed: rule.goldCost
    };
  }
  return {
    success: false,
    newStage: state.stage,
    newBlessValue: state.blessValue + rule.blessPerFail,
    featherConsumed: rule.featherCost,
    goldConsumed: rule.goldCost
  };
}
function equipWing(state, wingId) {
  const def = getWingDefinition(wingId);
  if (!def) return state;
  return {
    wingId,
    stage: def.stage,
    blessValue: state.blessValue,
    equipped: true
  };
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

// server/cloudfunctions/wing/index.ts
var cloudFunction;
function getCloudFunction() {
  cloudFunction ??= new FakeWingCloudFunction();
  return cloudFunction;
}
async function main(event) {
  return dispatchCloudFunction(getCloudFunction(), event);
}
var FakeWingCloudFunction = class {
  wingStates = /* @__PURE__ */ new Map();
  playerClasses = /* @__PURE__ */ new Map();
  upgradeRequests = /* @__PURE__ */ new Map();
  setPlayerClass(roleId, classReq) {
    this.playerClasses.set(roleId, classReq);
  }
  getState(roleId) {
    let state = this.wingStates.get(roleId);
    if (!state) {
      state = createWingState();
      this.wingStates.set(roleId, state);
    }
    return state;
  }
  list(request) {
    const classReq = this.playerClasses.get(request.meta.roleId) ?? "sword";
    const state = this.getState(request.meta.roleId);
    return {
      ok: true,
      data: { state, availableWings: getWingsForClass(classReq) }
    };
  }
  upgrade(request) {
    const requestKey = `${request.meta.roleId}:${request.meta.requestId}:wing-upgrade`;
    const existing = this.upgradeRequests.get(requestKey);
    if (existing) {
      if (existing.targetWingId !== request.targetWingId) {
        return { ok: false, errorCode: "ERR_WING_IDEMPOTENCY_CONFLICT", messageKey: "error.wing_idempotency_conflict" };
      }
      return { ok: true, data: cloneWingUpgradeResponse(existing.response) };
    }
    const state = this.getState(request.meta.roleId);
    if (!state.wingId) {
      return { ok: false, errorCode: "no_wing_equipped" };
    }
    const seed = hashSeed(`${request.meta.configVersion}:wing:${request.meta.roleId}:${request.meta.requestId}:${request.targetWingId}:${state.stage}`);
    const result = attemptWingUpgrade(state, request.targetWingId, seed);
    if (result.success) {
      const classReq = this.playerClasses.get(request.meta.roleId) ?? "sword";
      const nextWing = getWingsForClass(classReq).find((w) => w.stage === result.newStage);
      const newState2 = {
        wingId: nextWing?.wingId ?? state.wingId,
        stage: result.newStage,
        blessValue: result.newBlessValue,
        equipped: true
      };
      this.wingStates.set(request.meta.roleId, newState2);
      const response2 = { result, state: newState2 };
      this.upgradeRequests.set(requestKey, { targetWingId: request.targetWingId, response: response2 });
      return { ok: true, data: cloneWingUpgradeResponse(response2) };
    }
    const newState = { ...state, blessValue: result.newBlessValue };
    this.wingStates.set(request.meta.roleId, newState);
    const response = { result, state: newState };
    this.upgradeRequests.set(requestKey, { targetWingId: request.targetWingId, response });
    return { ok: true, data: cloneWingUpgradeResponse(response) };
  }
  equip(request) {
    const state = this.getState(request.meta.roleId);
    const newState = equipWing(state, request.wingId);
    this.wingStates.set(request.meta.roleId, newState);
    return { ok: true, data: { state: newState } };
  }
};
function cloneWingUpgradeResponse(response) {
  return {
    result: { ...response.result },
    state: { ...response.state }
  };
}
export {
  FakeWingCloudFunction,
  main
};
