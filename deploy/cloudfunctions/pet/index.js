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

// shared/domain/pet.ts
var PET_DEFINITIONS = [
  { petId: "pet_black_crystal", name: "\u9ED1\u6676\u9B54\u7075", quality: "blue", chopAtkBonus: 0.05, damageReduction: 0, chopEfficiency: 0, qiRegenBonus: 0, comboLimitBonus: 0, dropQualityMinBonus: 0, atkBonus: 0, critRateBonus: 0, allAttrBonus: 0, rareDropBonus: 0, maxLevel: 5 },
  { petId: "pet_holy_wing", name: "\u5723\u7FFC\u4E4B\u7075", quality: "blue", chopAtkBonus: 0, damageReduction: 0.05, chopEfficiency: 0, qiRegenBonus: 0, comboLimitBonus: 0, dropQualityMinBonus: 0, atkBonus: 0, critRateBonus: 0, allAttrBonus: 0, rareDropBonus: 0, maxLevel: 5 },
  { petId: "pet_thunder_horn", name: "\u96F7\u89D2\u517D", quality: "purple", chopAtkBonus: 0, damageReduction: 0, chopEfficiency: 0.05, qiRegenBonus: 0.1, comboLimitBonus: 0, dropQualityMinBonus: 0, atkBonus: 0, critRateBonus: 0, allAttrBonus: 0, rareDropBonus: 0, maxLevel: 5 },
  { petId: "pet_frost_dragon", name: "\u6781\u5BD2\u9F99\u9B42", quality: "purple", chopAtkBonus: 0, damageReduction: 0, chopEfficiency: 0, qiRegenBonus: 0, comboLimitBonus: 0, dropQualityMinBonus: 0, atkBonus: 0, critRateBonus: 0, allAttrBonus: 0, rareDropBonus: 0, maxLevel: 5 },
  { petId: "pet_shadow_soul", name: "\u6697\u5F71\u4E4B\u9B42", quality: "orange", chopAtkBonus: 0, damageReduction: 0, chopEfficiency: 0, qiRegenBonus: 0, comboLimitBonus: 5, dropQualityMinBonus: 1, atkBonus: 0, critRateBonus: 0, allAttrBonus: 0, rareDropBonus: 0, maxLevel: 5 },
  { petId: "pet_flame_war", name: "\u70C8\u7130\u6218\u7075", quality: "orange", chopAtkBonus: 0, damageReduction: 0, chopEfficiency: 0, qiRegenBonus: 0, comboLimitBonus: 0, dropQualityMinBonus: 0, atkBonus: 0.12, critRateBonus: 0.05, allAttrBonus: 0, rareDropBonus: 0, maxLevel: 5 },
  { petId: "pet_chaos_demon", name: "\u6DF7\u6C8C\u9B54\u7075", quality: "gold", chopAtkBonus: 0, damageReduction: 0, chopEfficiency: 0, qiRegenBonus: 0, comboLimitBonus: 0, dropQualityMinBonus: 0, atkBonus: 0, critRateBonus: 0, allAttrBonus: 0.1, rareDropBonus: 0.15, maxLevel: 5 }
];
var UPGRADE_COSTS = [
  { fragments: 5, beastPill: 2, lingshi: 800, xiwei: 0 },
  { fragments: 10, beastPill: 5, lingshi: 2e3, xiwei: 0 },
  { fragments: 20, beastPill: 10, lingshi: 5e3, xiwei: 50 },
  { fragments: 40, beastPill: 20, lingshi: 1e4, xiwei: 100 }
];
function createPetState() {
  return { pets: [], activePetId: null };
}
function getPetDefinition(petId) {
  return PET_DEFINITIONS.find((p) => p.petId === petId);
}
function addPet(state, petId) {
  if (state.pets.some((p) => p.petId === petId)) return state;
  return {
    ...state,
    pets: [...state.pets, { petId, level: 1, isActive: false }]
  };
}
function activatePet(state, petId) {
  if (!state.pets.some((p) => p.petId === petId)) return state;
  const updatedPets = state.pets.map((p) => ({
    ...p,
    isActive: p.petId === petId
  }));
  return { ...state, pets: updatedPets, activePetId: petId };
}
function getUpgradeCost(petId, currentLevel) {
  const def = getPetDefinition(petId);
  if (!def) return null;
  if (currentLevel >= def.maxLevel) return null;
  const idx = currentLevel - 1;
  if (idx < 0 || idx >= UPGRADE_COSTS.length) return null;
  return UPGRADE_COSTS[idx];
}
function upgradePet(state, petId) {
  const petIdx = state.pets.findIndex((p) => p.petId === petId);
  if (petIdx === -1) return null;
  const pet = state.pets[petIdx];
  const cost = getUpgradeCost(petId, pet.level);
  if (!cost) return null;
  const newPets = [...state.pets];
  newPets[petIdx] = { ...pet, level: pet.level + 1 };
  return { state: { ...state, pets: newPets }, newLevel: pet.level + 1, cost };
}

// server/cloudfunctions/pet/index.ts
var cloudFunction;
function getCloudFunction() {
  cloudFunction ??= new FakePetCloudFunction();
  return cloudFunction;
}
async function main(event) {
  return dispatchCloudFunction(getCloudFunction(), event);
}
var FakePetCloudFunction = class {
  petStates = /* @__PURE__ */ new Map();
  upgradeRequests = /* @__PURE__ */ new Map();
  getState(roleId) {
    let state = this.petStates.get(roleId);
    if (!state) {
      state = createPetState();
      this.petStates.set(roleId, state);
    }
    return state;
  }
  grantPet(roleId, petId) {
    const state = this.getState(roleId);
    this.petStates.set(roleId, addPet(state, petId));
  }
  list(request) {
    const state = this.getState(request.meta.roleId);
    return { ok: true, data: { state, availablePets: PET_DEFINITIONS } };
  }
  activate(request) {
    const state = this.getState(request.meta.roleId);
    const newState = activatePet(state, request.petId);
    this.petStates.set(request.meta.roleId, newState);
    return { ok: true, data: { state: newState } };
  }
  upgrade(request) {
    const requestKey = `${request.meta.roleId}:${request.meta.requestId}:pet-upgrade`;
    const existing = this.upgradeRequests.get(requestKey);
    if (existing) {
      if (existing.petId !== request.petId) {
        return { ok: false, errorCode: "ERR_PET_IDEMPOTENCY_CONFLICT", messageKey: "error.pet_idempotency_conflict" };
      }
      return { ok: true, data: clonePetUpgradeResponse(existing.response) };
    }
    const state = this.getState(request.meta.roleId);
    const result = upgradePet(state, request.petId);
    if (!result) {
      return { ok: false, errorCode: "pet_upgrade_failed" };
    }
    this.petStates.set(request.meta.roleId, result.state);
    const response = { state: result.state, newLevel: result.newLevel, cost: result.cost };
    this.upgradeRequests.set(requestKey, { petId: request.petId, response });
    return { ok: true, data: clonePetUpgradeResponse(response) };
  }
};
function clonePetUpgradeResponse(response) {
  return {
    state: {
      activePetId: response.state.activePetId,
      pets: response.state.pets.map((pet) => ({ ...pet }))
    },
    newLevel: response.newLevel,
    cost: { ...response.cost }
  };
}
export {
  FakePetCloudFunction,
  main
};
