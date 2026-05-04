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

// shared/domain/mount.ts
var MOUNT_DEFINITIONS = [
  { mountId: "mount_unicorn", name: "\u72EC\u89D2\u517D", quality: "blue", offlineBonus: 0.05, extraDungeonCount: 0, offlineDropBonus: 0, chopEfficiency: 0, qiCostReduction: 0, critDmgBonus: 0, comboBufferBonus: 0, allAttrBonus: 0, chopEfficiencyHigh: 0, maxLevel: 5 },
  { mountId: "mount_ghost_horse", name: "\u9B3C\u9A6C", quality: "purple", offlineBonus: 0, extraDungeonCount: 1, offlineDropBonus: 0.05, chopEfficiency: 0, qiCostReduction: 0, critDmgBonus: 0, comboBufferBonus: 0, allAttrBonus: 0, chopEfficiencyHigh: 0, maxLevel: 5 },
  { mountId: "mount_fire_kirin", name: "\u7384\u706B\u9E92\u9E9F", quality: "orange", offlineBonus: 0, extraDungeonCount: 0, offlineDropBonus: 0, chopEfficiency: 0.08, qiCostReduction: 0.1, critDmgBonus: 0, comboBufferBonus: 0, allAttrBonus: 0, chopEfficiencyHigh: 0, maxLevel: 5 },
  { mountId: "mount_dark_wolf", name: "\u5E7D\u51A5\u6218\u72FC", quality: "orange", offlineBonus: 0, extraDungeonCount: 0, offlineDropBonus: 0, chopEfficiency: 0, qiCostReduction: 0, critDmgBonus: 0.2, comboBufferBonus: 1, allAttrBonus: 0, chopEfficiencyHigh: 0, maxLevel: 5 },
  { mountId: "mount_thunder_kirin", name: "\u5929\u96F7\u9E92\u9E9F", quality: "gold", offlineBonus: 0, extraDungeonCount: 0, offlineDropBonus: 0, chopEfficiency: 0, qiCostReduction: 0, critDmgBonus: 0, comboBufferBonus: 0, allAttrBonus: 0.05, chopEfficiencyHigh: 0.12, maxLevel: 5 }
];
var UPGRADE_COSTS = [
  { fragments: 5, beastPill: 2, lingshi: 800, xiwei: 0 },
  { fragments: 10, beastPill: 5, lingshi: 2e3, xiwei: 0 },
  { fragments: 20, beastPill: 10, lingshi: 5e3, xiwei: 50 },
  { fragments: 40, beastPill: 20, lingshi: 1e4, xiwei: 100 }
];
function createMountState() {
  return { mounts: [], activeMountId: null };
}
function getMountDefinition(mountId) {
  return MOUNT_DEFINITIONS.find((m) => m.mountId === mountId);
}
function addMount(state, mountId) {
  if (state.mounts.some((m) => m.mountId === mountId)) return state;
  return {
    ...state,
    mounts: [...state.mounts, { mountId, level: 1, isActive: false }]
  };
}
function activateMount(state, mountId) {
  if (!state.mounts.some((m) => m.mountId === mountId)) return state;
  const updatedMounts = state.mounts.map((m) => ({
    ...m,
    isActive: m.mountId === mountId
  }));
  return { ...state, mounts: updatedMounts, activeMountId: mountId };
}
function getUpgradeCost(mountId, currentLevel) {
  const def = getMountDefinition(mountId);
  if (!def) return null;
  if (currentLevel >= def.maxLevel) return null;
  const idx = currentLevel - 1;
  if (idx < 0 || idx >= UPGRADE_COSTS.length) return null;
  return UPGRADE_COSTS[idx];
}
function upgradeMount(state, mountId) {
  const mountIdx = state.mounts.findIndex((m) => m.mountId === mountId);
  if (mountIdx === -1) return null;
  const mount = state.mounts[mountIdx];
  const cost = getUpgradeCost(mountId, mount.level);
  if (!cost) return null;
  const newMounts = [...state.mounts];
  newMounts[mountIdx] = { ...mount, level: mount.level + 1 };
  return { state: { ...state, mounts: newMounts }, newLevel: mount.level + 1, cost };
}

// server/cloudfunctions/mount/index.ts
var cloudFunction;
function getCloudFunction() {
  cloudFunction ??= new FakeMountCloudFunction();
  return cloudFunction;
}
async function main(event) {
  return dispatchCloudFunction(getCloudFunction(), event);
}
var FakeMountCloudFunction = class {
  mountStates = /* @__PURE__ */ new Map();
  upgradeRequests = /* @__PURE__ */ new Map();
  getState(roleId) {
    let state = this.mountStates.get(roleId);
    if (!state) {
      state = createMountState();
      this.mountStates.set(roleId, state);
    }
    return state;
  }
  grantMount(roleId, mountId) {
    const state = this.getState(roleId);
    this.mountStates.set(roleId, addMount(state, mountId));
  }
  list(request) {
    const state = this.getState(request.meta.roleId);
    return { ok: true, data: { state, availableMounts: MOUNT_DEFINITIONS } };
  }
  activate(request) {
    const state = this.getState(request.meta.roleId);
    const newState = activateMount(state, request.mountId);
    this.mountStates.set(request.meta.roleId, newState);
    return { ok: true, data: { state: newState } };
  }
  upgrade(request) {
    const requestKey = `${request.meta.roleId}:${request.meta.requestId}:mount-upgrade`;
    const existing = this.upgradeRequests.get(requestKey);
    if (existing) {
      if (existing.mountId !== request.mountId) {
        return { ok: false, errorCode: "ERR_MOUNT_IDEMPOTENCY_CONFLICT", messageKey: "error.mount_idempotency_conflict" };
      }
      return { ok: true, data: cloneMountUpgradeResponse(existing.response) };
    }
    const state = this.getState(request.meta.roleId);
    const result = upgradeMount(state, request.mountId);
    if (!result) {
      return { ok: false, errorCode: "mount_upgrade_failed" };
    }
    this.mountStates.set(request.meta.roleId, result.state);
    const response = { state: result.state, newLevel: result.newLevel, cost: result.cost };
    this.upgradeRequests.set(requestKey, { mountId: request.mountId, response });
    return { ok: true, data: cloneMountUpgradeResponse(response) };
  }
};
function cloneMountUpgradeResponse(response) {
  return {
    state: {
      activeMountId: response.state.activeMountId,
      mounts: response.state.mounts.map((mount) => ({ ...mount }))
    },
    newLevel: response.newLevel,
    cost: { ...response.cost }
  };
}
export {
  FakeMountCloudFunction,
  main
};
