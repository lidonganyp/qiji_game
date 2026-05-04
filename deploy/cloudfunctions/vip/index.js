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

// shared/domain/vip.ts
var VIP_LEVELS = [
  { vipLevel: 0, totalRecharge: 0, comboLimit: 10, backpackBonus: 0, extraDungeonCount: 0, stallSlots: 3, tradeSlots: 3, dailyRefineStones: 0, expBonus: 0 },
  { vipLevel: 1, totalRecharge: 1, comboLimit: 10, backpackBonus: 10, extraDungeonCount: 0, stallSlots: 3, tradeSlots: 3, dailyRefineStones: 0, expBonus: 0 },
  { vipLevel: 2, totalRecharge: 6, comboLimit: 20, backpackBonus: 20, extraDungeonCount: 0, stallSlots: 4, tradeSlots: 4, dailyRefineStones: 0, expBonus: 0 },
  { vipLevel: 3, totalRecharge: 30, comboLimit: 20, backpackBonus: 30, extraDungeonCount: 0, stallSlots: 5, tradeSlots: 5, dailyRefineStones: 0, expBonus: 0 },
  { vipLevel: 4, totalRecharge: 100, comboLimit: 20, backpackBonus: 40, extraDungeonCount: 1, stallSlots: 6, tradeSlots: 6, dailyRefineStones: 5, expBonus: 0.05 },
  { vipLevel: 5, totalRecharge: 300, comboLimit: 20, backpackBonus: 50, extraDungeonCount: 1, stallSlots: 7, tradeSlots: 7, dailyRefineStones: 10, expBonus: 0.1 },
  { vipLevel: 6, totalRecharge: 800, comboLimit: 25, backpackBonus: 60, extraDungeonCount: 2, stallSlots: 8, tradeSlots: 8, dailyRefineStones: 15, expBonus: 0.15 },
  { vipLevel: 7, totalRecharge: 2e3, comboLimit: 25, backpackBonus: 80, extraDungeonCount: 2, stallSlots: 9, tradeSlots: 9, dailyRefineStones: 20, expBonus: 0.2 },
  { vipLevel: 8, totalRecharge: 5e3, comboLimit: 30, backpackBonus: 100, extraDungeonCount: 3, stallSlots: 10, tradeSlots: 10, dailyRefineStones: 30, expBonus: 0.25 },
  { vipLevel: 9, totalRecharge: 1e4, comboLimit: 35, backpackBonus: 150, extraDungeonCount: 5, stallSlots: 15, tradeSlots: 15, dailyRefineStones: 50, expBonus: 0.3 }
];
function createVipState() {
  return { vipLevel: 0, totalRecharged: 0, monthlyCardExpiry: 0, lifetimeCard: false, dailyRefineClaimed: false };
}
function getVipLevelDefinition(level) {
  return VIP_LEVELS.find((v) => v.vipLevel === level);
}
function calculateVipLevel(totalRecharged) {
  let level = 0;
  for (const def of VIP_LEVELS) {
    if (totalRecharged >= def.totalRecharge) {
      level = def.vipLevel;
    }
  }
  return level;
}
function addRecharge(state, amount) {
  const newTotal = state.totalRecharged + amount;
  const newLevel = calculateVipLevel(newTotal);
  const changed = newLevel > state.vipLevel;
  return {
    state: { ...state, totalRecharged: newTotal, vipLevel: newLevel },
    vipLevelChanged: changed,
    newVipLevel: newLevel
  };
}
function getDailyRefineStones(state) {
  const def = getVipLevelDefinition(state.vipLevel);
  return def?.dailyRefineStones ?? 0;
}
function claimDailyRefineStones(state) {
  if (state.dailyRefineClaimed) return { state, rewards: [] };
  const count = getDailyRefineStones(state);
  if (count <= 0) return { state, rewards: [] };
  return {
    state: { ...state, dailyRefineClaimed: true },
    rewards: [{ itemId: "item_refine_stone", amount: count }]
  };
}
function resetDailyClaims(state) {
  return { ...state, dailyRefineClaimed: false };
}

// shared/domain/assets.ts
var MVP_INVENTORY_CAPACITY = 40;
function createPlayerAssetState(roleId) {
  return {
    roleId,
    balances: {},
    inventory: [],
    equipment: [],
    ledger: [],
    appliedOperations: []
  };
}
function grantRewards(input) {
  if (input.state.appliedOperations.includes(input.operationId)) {
    return {
      ok: true,
      state: input.state,
      applied: false,
      ledgerEntries: input.state.ledger.filter(
        (entry) => entry.operationId === input.operationId
      )
    };
  }
  const balances = { ...input.state.balances };
  const inventory = input.state.inventory.map((stack) => ({ ...stack }));
  const ledgerEntries = [];
  if (!canFitInventoryRewards(input.state, input.rewards, input.currencyItemIds)) {
    return assetGrantError(input.state, "ERR_INVENTORY_FULL", "error.inventory_full");
  }
  input.rewards.forEach((reward, index) => {
    assertPositiveInteger(reward.amount, reward.itemId);
    if (input.currencyItemIds.includes(reward.itemId)) {
      balances[reward.itemId] = (balances[reward.itemId] ?? 0) + reward.amount;
    } else {
      addInventoryStack(inventory, reward);
    }
    ledgerEntries.push({
      ledgerId: `${input.operationId}:${index}`,
      roleId: input.state.roleId,
      source: input.source,
      operationId: input.operationId,
      itemId: reward.itemId,
      amount: reward.amount,
      bindRule: reward.bindRule,
      createdAt: input.createdAt
    });
  });
  return {
    ok: true,
    state: {
      roleId: input.state.roleId,
      balances,
      inventory,
      equipment: input.state.equipment.map((equipment) => ({
        ...equipment,
        affixes: equipment.affixes.map((affix) => ({ ...affix })),
        buildTags: [...equipment.buildTags]
      })),
      ledger: [...input.state.ledger, ...ledgerEntries],
      appliedOperations: [...input.state.appliedOperations, input.operationId]
    },
    applied: true,
    ledgerEntries
  };
}
function createEquipmentInstance(input) {
  return {
    equipId: input.equipId,
    tierId: input.tierId,
    slot: input.slot,
    quality: input.quality,
    levelReq: input.levelReq,
    refineLevel: 0,
    blessValue: 0,
    appendLevel: 0,
    bindRule: input.bindRule,
    affixes: input.affixes?.map((affix) => ({ ...affix })) ?? [],
    buildTags: [...input.buildTags ?? []],
    battleScore: input.battleScore ?? 0,
    equipped: false
  };
}
function getInventorySummary(state) {
  const used = getBackpackUsed(state);
  const free = Math.max(MVP_INVENTORY_CAPACITY - used, 0);
  return {
    capacity: MVP_INVENTORY_CAPACITY,
    used,
    free,
    full: free === 0
  };
}
function equipItem(input) {
  if (input.state.appliedOperations.includes(input.operationId)) {
    return idempotentEquipmentResult(input.state, input.operationId);
  }
  const equipment = cloneEquipmentList(input.state.equipment);
  const target = equipment.find((item) => item.equipId === input.equipId);
  if (!target) {
    return equipmentError("ERR_EQUIPMENT_NOT_FOUND", "error.equipment_not_found");
  }
  if (target.equipped) {
    return equipmentError("ERR_EQUIPMENT_ALREADY_EQUIPPED", "error.equipment_already_equipped");
  }
  const previous = equipment.find((item) => item.equipped && item.slot === target.slot);
  if (previous) {
    previous.equipped = false;
  }
  target.equipped = true;
  return commitEquipmentMutation({
    state: input.state,
    equipment,
    operationId: input.operationId,
    createdAt: input.createdAt,
    itemId: target.equipId,
    amount: 1,
    bindRule: target.bindRule
  });
}
function unequipItem(input) {
  if (input.state.appliedOperations.includes(input.operationId)) {
    return idempotentEquipmentResult(input.state, input.operationId);
  }
  const currentSummary = getInventorySummary(input.state);
  if (currentSummary.free <= 0) {
    return equipmentError("ERR_INVENTORY_FULL", "error.inventory_full");
  }
  const equipment = cloneEquipmentList(input.state.equipment);
  const target = equipment.find((item) => item.equipId === input.equipId);
  if (!target) {
    return equipmentError("ERR_EQUIPMENT_NOT_FOUND", "error.equipment_not_found");
  }
  if (!target.equipped) {
    return equipmentError("ERR_EQUIPMENT_NOT_EQUIPPED", "error.equipment_not_equipped");
  }
  target.equipped = false;
  return commitEquipmentMutation({
    state: input.state,
    equipment,
    operationId: input.operationId,
    createdAt: input.createdAt,
    itemId: target.equipId,
    amount: 1,
    bindRule: target.bindRule
  });
}
function decomposeEquipment(input) {
  if (input.state.appliedOperations.includes(input.operationId)) {
    return idempotentDecomposeResult(input.state, input.operationId);
  }
  const uniqueEquipIds = Array.from(new Set(input.equipIds));
  if (uniqueEquipIds.length === 0) {
    return equipmentError("ERR_EQUIPMENT_NOT_FOUND", "error.equipment_not_found");
  }
  const equipment = cloneEquipmentList(input.state.equipment);
  const targets = uniqueEquipIds.map((equipId) => equipment.find((item) => item.equipId === equipId));
  if (targets.some((item) => !item)) {
    return equipmentError("ERR_EQUIPMENT_NOT_FOUND", "error.equipment_not_found");
  }
  const resolvedTargets = targets;
  if (resolvedTargets.some((item) => item.equipped)) {
    return equipmentError("ERR_EQUIPMENT_EQUIPPED", "error.equipment_equipped");
  }
  const maxQuality = highestQuality(resolvedTargets.map((item) => item.quality));
  if (requiresDecomposeConfirm(maxQuality) && input.confirmQuality !== maxQuality) {
    return equipmentError("ERR_DECOMPOSE_CONFIRM_REQUIRED", "error.decompose_confirm_required");
  }
  const removedIds = new Set(uniqueEquipIds);
  const stateAfterRemoval = {
    ...input.state,
    equipment: input.state.equipment.filter((item) => !removedIds.has(item.equipId))
  };
  const rewards = mergeRewards(resolvedTargets.flatMap(resolveDecomposeRewards));
  if (!canFitInventoryRewards(stateAfterRemoval, rewards, [])) {
    return equipmentError("ERR_INVENTORY_FULL", "error.inventory_full");
  }
  const balances = { ...input.state.balances };
  const inventory = input.state.inventory.map((stack) => ({ ...stack }));
  const ledgerEntries = [];
  rewards.forEach((reward, index) => {
    addInventoryStack(inventory, reward);
    ledgerEntries.push({
      ledgerId: `${input.operationId}:${index}`,
      roleId: input.state.roleId,
      source: "equipment",
      operationId: input.operationId,
      itemId: reward.itemId,
      amount: reward.amount,
      bindRule: reward.bindRule,
      createdAt: input.createdAt
    });
  });
  const nextState = {
    roleId: input.state.roleId,
    balances,
    inventory,
    equipment: equipment.filter((item) => !removedIds.has(item.equipId)),
    ledger: [...input.state.ledger, ...ledgerEntries],
    appliedOperations: [...input.state.appliedOperations, input.operationId]
  };
  return {
    ok: true,
    state: nextState,
    rewards,
    ledgerEntries,
    removedEquipIds: uniqueEquipIds,
    battleScoreDelta: -sumBattleScore(resolvedTargets)
  };
}
function addInventoryStack(inventory, reward) {
  const existing = inventory.find(
    (stack) => stack.itemId === reward.itemId && stack.bindRule === reward.bindRule
  );
  if (existing) {
    existing.amount += reward.amount;
    return;
  }
  inventory.push({ ...reward });
}
function canFitInventoryRewards(state, rewards, currencyItemIds) {
  const inventory = state.inventory.map((stack) => ({ ...stack }));
  for (const reward of rewards) {
    if (currencyItemIds.includes(reward.itemId)) {
      continue;
    }
    const existing = inventory.find(
      (stack) => stack.itemId === reward.itemId && stack.bindRule === reward.bindRule
    );
    if (existing) {
      continue;
    }
    const used = inventory.length + state.equipment.filter((item) => !item.equipped).length;
    if (used >= MVP_INVENTORY_CAPACITY) {
      return false;
    }
    inventory.push({ ...reward });
  }
  return true;
}
function getBackpackUsed(state) {
  return state.inventory.length + state.equipment.filter((item) => !item.equipped).length;
}
function commitEquipmentMutation(input) {
  const beforeScore = sumBattleScore(input.state.equipment.filter((item) => item.equipped));
  const afterScore = sumBattleScore(input.equipment.filter((item) => item.equipped));
  const ledgerEntry = {
    ledgerId: `${input.operationId}:0`,
    roleId: input.state.roleId,
    source: "equipment",
    operationId: input.operationId,
    itemId: input.itemId,
    amount: input.amount,
    bindRule: input.bindRule,
    createdAt: input.createdAt
  };
  return {
    ok: true,
    state: {
      roleId: input.state.roleId,
      balances: { ...input.state.balances },
      inventory: input.state.inventory.map((stack) => ({ ...stack })),
      equipment: input.equipment,
      ledger: [...input.state.ledger, ledgerEntry],
      appliedOperations: [...input.state.appliedOperations, input.operationId]
    },
    ledgerEntries: [ledgerEntry],
    battleScoreDelta: afterScore - beforeScore
  };
}
function cloneEquipmentList(equipment) {
  return equipment.map((item) => ({
    ...item,
    affixes: item.affixes.map((affix) => ({ ...affix })),
    buildTags: [...item.buildTags]
  }));
}
function idempotentEquipmentResult(state, operationId) {
  return {
    ok: true,
    state,
    ledgerEntries: state.ledger.filter((entry) => entry.operationId === operationId),
    battleScoreDelta: 0
  };
}
function idempotentDecomposeResult(state, operationId) {
  return {
    ok: true,
    state,
    rewards: state.ledger.filter((entry) => entry.operationId === operationId).map((entry) => ({ itemId: entry.itemId, amount: entry.amount, bindRule: entry.bindRule })),
    ledgerEntries: state.ledger.filter((entry) => entry.operationId === operationId),
    removedEquipIds: [],
    battleScoreDelta: 0
  };
}
function equipmentError(errorCode, messageKey) {
  return { ok: false, errorCode, messageKey };
}
function assetGrantError(state, errorCode, messageKey) {
  return { ok: false, state, applied: false, ledgerEntries: [], errorCode, messageKey };
}
function resolveDecomposeRewards(equipment) {
  const amountByQuality = {
    white: 1,
    green: 3,
    blue: 6,
    purple: 12,
    orange: 30,
    red: 45
  };
  const rewards = [
    { itemId: "item_refine_stone", amount: amountByQuality[equipment.quality], bindRule: "bound" }
  ];
  if (equipment.quality === "orange" || equipment.quality === "red") {
    rewards.push({ itemId: "item_lingyun_shard", amount: 2, bindRule: "bound" });
  }
  return rewards;
}
function mergeRewards(rewards) {
  const merged = [];
  for (const reward of rewards) {
    const existing = merged.find(
      (item) => item.itemId === reward.itemId && item.bindRule === reward.bindRule
    );
    if (existing) {
      existing.amount += reward.amount;
    } else {
      merged.push({ ...reward });
    }
  }
  return merged;
}
function requiresDecomposeConfirm(quality) {
  return qualityRank(quality) >= qualityRank("purple");
}
function highestQuality(qualities) {
  return qualities.reduce(
    (highest, quality) => qualityRank(quality) > qualityRank(highest) ? quality : highest
  );
}
function qualityRank(quality) {
  const ranks = {
    white: 1,
    green: 2,
    blue: 3,
    purple: 4,
    orange: 5,
    red: 6
  };
  return ranks[quality];
}
function sumBattleScore(equipment) {
  return equipment.reduce((sum, item) => sum + item.battleScore, 0);
}
function assertPositiveInteger(amount, itemId) {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error(`reward amount must be a positive integer: ${itemId}`);
  }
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

// shared/domain/refine.ts
function attemptRefine(input) {
  if (input.state.appliedOperations.includes(input.operationId)) {
    return idempotentRefineResult(input.state, input.operationId, input.equipId);
  }
  const equipment = cloneEquipmentList2(input.state.equipment);
  const target = equipment.find((item) => item.equipId === input.equipId);
  if (!target) {
    return refineError("ERR_EQUIPMENT_NOT_FOUND", "error.equipment_not_found");
  }
  if (target.refineLevel >= 10 || input.targetLevel > 10) {
    return refineError("ERR_REFINE_MAX_LEVEL", "error.refine_max_level");
  }
  if (input.targetLevel !== target.refineLevel + 1 || input.config.refineLevel !== input.targetLevel) {
    return refineError("ERR_REFINE_TARGET_LEVEL", "error.refine_target_level");
  }
  if (!hasInventoryCost(input.state.inventory, input.config.costItems) || !hasCurrencyCost(input.state.balances, input.config.costCurrency)) {
    return refineError("ERR_ASSET_NOT_ENOUGH", "error.asset_not_enough");
  }
  const inventory = consumeInventoryCost(input.state.inventory, input.config.costItems);
  const balances = consumeCurrencyCost(input.state.balances, input.config.costCurrency);
  const previousLevel = target.refineLevel;
  const previousBlessValue = target.blessValue;
  const forcedByBless = typeof input.config.blessRequired === "number" && previousBlessValue >= input.config.blessRequired;
  const success = forcedByBless || deterministicUnit(input.seed) < input.config.successRate;
  if (success) {
    target.refineLevel = input.targetLevel;
    target.blessValue = 0;
  } else {
    target.refineLevel = resolveFailedLevel(previousLevel, input.config.failRule);
    target.blessValue = input.targetLevel >= 10 ? previousBlessValue + 2 : previousBlessValue;
  }
  const itemLedgerEntries = input.config.costItems.map((cost, index) => ({
    ledgerId: `${input.operationId}:${index}`,
    roleId: input.state.roleId,
    source: "refine",
    operationId: input.operationId,
    itemId: cost.itemId,
    amount: -cost.amount,
    bindRule: "bound",
    createdAt: input.createdAt
  }));
  const currencyLedgerEntries = Object.entries(input.config.costCurrency).map(([itemId, amount], index) => ({
    ledgerId: `${input.operationId}:currency:${index}`,
    roleId: input.state.roleId,
    source: "refine",
    operationId: input.operationId,
    itemId,
    amount: -amount,
    bindRule: "bound",
    createdAt: input.createdAt
  }));
  const ledgerEntries = [...itemLedgerEntries, ...currencyLedgerEntries];
  const nextState = {
    roleId: input.state.roleId,
    balances,
    inventory,
    equipment,
    ledger: [...input.state.ledger, ...ledgerEntries],
    appliedOperations: [...input.state.appliedOperations, input.operationId]
  };
  return {
    ok: true,
    state: nextState,
    equip: cloneEquipment(target),
    success,
    applied: true,
    previousLevel,
    resolvedLevel: target.refineLevel,
    previousBlessValue,
    resolvedBlessValue: target.blessValue,
    consumed: [
      ...input.config.costItems.map((cost) => ({
        itemId: cost.itemId,
        amount: cost.amount,
        bindRule: "bound"
      })),
      ...Object.entries(input.config.costCurrency).map(([itemId, amount]) => ({
        itemId,
        amount,
        bindRule: "bound"
      }))
    ],
    ledgerEntries
  };
}
function idempotentRefineResult(state, operationId, equipId) {
  const equip = state.equipment.find((item) => item.equipId === equipId);
  if (!equip) {
    return refineError("ERR_EQUIPMENT_NOT_FOUND", "error.equipment_not_found");
  }
  const ledgerEntries = state.ledger.filter((entry) => entry.operationId === operationId);
  return {
    ok: true,
    state,
    equip: cloneEquipment(equip),
    success: false,
    applied: false,
    previousLevel: equip.refineLevel,
    resolvedLevel: equip.refineLevel,
    previousBlessValue: equip.blessValue,
    resolvedBlessValue: equip.blessValue,
    consumed: ledgerEntries.map((entry) => ({
      itemId: entry.itemId,
      amount: Math.abs(entry.amount),
      bindRule: entry.bindRule
    })),
    ledgerEntries
  };
}
function hasInventoryCost(inventory, costItems) {
  return costItems.every((cost) => {
    const existing = inventory.find((stack) => stack.itemId === cost.itemId && stack.bindRule === "bound");
    return (existing?.amount ?? 0) >= cost.amount;
  });
}
function hasCurrencyCost(balances, costCurrency) {
  return Object.entries(costCurrency).every(([itemId, amount]) => {
    if (!Number.isInteger(amount) || amount < 0) return false;
    return (balances[itemId] ?? 0) >= amount;
  });
}
function consumeInventoryCost(inventory, costItems) {
  const next = inventory.map((stack) => ({ ...stack }));
  for (const cost of costItems) {
    const existing = next.find((stack) => stack.itemId === cost.itemId && stack.bindRule === "bound");
    if (!existing) {
      continue;
    }
    existing.amount -= cost.amount;
  }
  return next.filter((stack) => stack.amount > 0);
}
function consumeCurrencyCost(balances, costCurrency) {
  const next = { ...balances };
  for (const [itemId, amount] of Object.entries(costCurrency)) {
    if (amount === 0) continue;
    next[itemId] = (next[itemId] ?? 0) - amount;
  }
  return next;
}
function resolveFailedLevel(previousLevel, failRule) {
  if (failRule === "keep") {
    return previousLevel;
  }
  if (failRule === "downgrade") {
    if (previousLevel >= 12) {
      return 12;
    }
    if (previousLevel >= 9) {
      return previousLevel - 1;
    }
    return 6;
  }
  if (failRule === "reset") {
    return 0;
  }
  return previousLevel;
}
function cloneEquipmentList2(equipment) {
  return equipment.map(cloneEquipment);
}
function cloneEquipment(equipment) {
  return {
    ...equipment,
    affixes: equipment.affixes.map((affix) => ({ ...affix })),
    buildTags: [...equipment.buildTags]
  };
}
function refineError(errorCode, messageKey) {
  return { ok: false, errorCode, messageKey };
}

// server/runtime/inMemoryAssetStore.ts
var MVP_CURRENCY_ITEM_IDS = ["item_lingshi"];
var InMemoryAssetStore = class {
  states = /* @__PURE__ */ new Map();
  getSnapshot(roleId) {
    return cloneState(this.getOrCreate(roleId));
  }
  setSnapshotForTesting(state) {
    this.states.set(state.roleId, cloneState(state));
  }
  grantRewards(input) {
    const current = this.getOrCreate(input.roleId);
    const result = grantRewards({
      state: current,
      rewards: input.rewards,
      source: input.source,
      operationId: input.operationId,
      createdAt: input.createdAt,
      currencyItemIds: MVP_CURRENCY_ITEM_IDS
    });
    if (result.ok) {
      this.states.set(input.roleId, result.state);
    }
    if (!result.ok) {
      return { ...result, state: cloneState(result.state) };
    }
    return {
      ...result,
      state: cloneState(result.state),
      ledgerEntries: result.ledgerEntries.map((entry) => ({ ...entry }))
    };
  }
  addEquipment(input) {
    const current = this.getOrCreate(input.roleId);
    const equipment = createEquipmentInstance({
      ...input.equipment,
      equipId: input.equipment.equipId ?? `${input.roleId}:equip:${current.equipment.length + 1}`
    });
    current.equipment.push(equipment);
    this.states.set(input.roleId, current);
    return cloneEquipment2(equipment);
  }
  equip(input) {
    const result = equipItem({ state: this.getOrCreate(input.roleId), ...input });
    return this.persistEquipmentMutation(result);
  }
  unequip(input) {
    const result = unequipItem({ state: this.getOrCreate(input.roleId), ...input });
    return this.persistEquipmentMutation(result);
  }
  decompose(input) {
    const result = decomposeEquipment({ state: this.getOrCreate(input.roleId), ...input });
    if (!result.ok) {
      return result;
    }
    this.states.set(input.roleId, result.state);
    return {
      ...result,
      state: cloneState(result.state),
      rewards: result.rewards.map((reward) => ({ ...reward })),
      ledgerEntries: result.ledgerEntries.map((entry) => ({ ...entry })),
      removedEquipIds: [...result.removedEquipIds]
    };
  }
  refine(input) {
    const result = attemptRefine({ state: this.getOrCreate(input.roleId), ...input });
    if (!result.ok) {
      return result;
    }
    this.states.set(input.roleId, result.state);
    return {
      ...result,
      state: cloneState(result.state),
      equip: cloneEquipment2(result.equip),
      consumed: result.consumed.map((stack) => ({ ...stack })),
      ledgerEntries: result.ledgerEntries.map((entry) => ({ ...entry }))
    };
  }
  reserveTradeItem(input) {
    const current = this.getOrCreate(input.roleId);
    if (current.appliedOperations.includes(input.operationId)) {
      return idempotentTradeAssetResult(current, input.operationId);
    }
    if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
      return tradeAssetError("ERR_INVALID_TRADE_QUANTITY", "error.invalid_trade_quantity");
    }
    const inventory = current.inventory.map((stack) => ({ ...stack }));
    const removed = removeInventoryAmount(inventory, input.itemId, input.quantity, "unbound");
    if (!removed.ok) {
      if (hasSufficientBoundStack(current, input.itemId, input.quantity)) {
        return tradeAssetError("ERR_TRADE_BOUND_ITEM", "error.trade_bound_item");
      }
      return tradeAssetError("ERR_TRADE_ITEM_NOT_OWNED", "error.trade_item_not_owned");
    }
    const ledgerEntry = tradeLedgerEntry({
      state: current,
      operationId: input.operationId,
      itemId: input.itemId,
      amount: -input.quantity,
      bindRule: removed.bindRule,
      createdAt: input.createdAt,
      index: 0
    });
    const state = {
      ...cloneState(current),
      inventory,
      ledger: [...current.ledger, ledgerEntry],
      appliedOperations: [...current.appliedOperations, input.operationId]
    };
    this.states.set(input.roleId, state);
    return { ok: true, state: cloneState(state), ledgerEntries: [ledgerEntry], applied: true };
  }
  releaseTradeItem(input) {
    const current = this.getOrCreate(input.roleId);
    if (current.appliedOperations.includes(input.operationId)) {
      return idempotentTradeAssetResult(current, input.operationId);
    }
    if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
      return tradeAssetError("ERR_INVALID_TRADE_QUANTITY", "error.invalid_trade_quantity");
    }
    const inventory = current.inventory.map((stack) => ({ ...stack }));
    addInventoryAmount(inventory, { itemId: input.itemId, amount: input.quantity, bindRule: input.bindRule });
    const ledgerEntry = tradeLedgerEntry({
      state: current,
      operationId: input.operationId,
      itemId: input.itemId,
      amount: input.quantity,
      bindRule: input.bindRule,
      createdAt: input.createdAt,
      index: 0
    });
    const state = {
      ...cloneState(current),
      inventory,
      ledger: [...current.ledger, ledgerEntry],
      appliedOperations: [...current.appliedOperations, input.operationId]
    };
    this.states.set(input.roleId, state);
    return { ok: true, state: cloneState(state), ledgerEntries: [ledgerEntry], applied: true };
  }
  settleTrade(input) {
    const buyer = this.getOrCreate(input.buyerRoleId);
    const seller = this.getOrCreate(input.listing.sellerRoleId);
    if (buyer.appliedOperations.includes(input.operationId) && seller.appliedOperations.includes(input.operationId)) {
      return {
        ok: true,
        buyerState: cloneState(buyer),
        sellerState: cloneState(seller),
        ledgerEntries: [...buyer.ledger, ...seller.ledger].filter((entry) => entry.operationId === input.operationId),
        applied: false
      };
    }
    if (input.buyerRoleId === input.listing.sellerRoleId) {
      return tradeSettlementError("ERR_CANNOT_BUY_OWN", "error.cannot_buy_own");
    }
    if (buyer.appliedOperations.includes(input.operationId) || seller.appliedOperations.includes(input.operationId)) {
      return tradeSettlementError("ERR_TRADE_PARTIAL_SETTLEMENT", "error.trade_partial_settlement");
    }
    const currencyItemId = tradeCurrencyItemId(input.listing.currency);
    const price = input.listing.price;
    if (!Number.isInteger(price) || price <= 0 || !Number.isInteger(input.listing.quantity) || input.listing.quantity <= 0) {
      return tradeSettlementError("ERR_INVALID_LISTING", "error.invalid_listing");
    }
    if ((buyer.balances[currencyItemId] ?? 0) < price) {
      return tradeSettlementError("ERR_TRADE_INSUFFICIENT_FUNDS", "error.trade_insufficient_funds");
    }
    if (!canFitInventory(buyer, { itemId: input.listing.itemId, amount: input.listing.quantity, bindRule: input.itemBindRule })) {
      return tradeSettlementError("ERR_INVENTORY_FULL", "error.inventory_full");
    }
    const buyerInventory = buyer.inventory.map((stack) => ({ ...stack }));
    addInventoryAmount(buyerInventory, { itemId: input.listing.itemId, amount: input.listing.quantity, bindRule: input.itemBindRule });
    const buyerBalances = { ...buyer.balances, [currencyItemId]: (buyer.balances[currencyItemId] ?? 0) - price };
    const sellerBalances = {
      ...seller.balances,
      [currencyItemId]: (seller.balances[currencyItemId] ?? 0) + price - input.tax
    };
    const buyerLedgerEntries = [
      tradeLedgerEntry({ state: buyer, operationId: input.operationId, itemId: currencyItemId, amount: -price, bindRule: "unbound", createdAt: input.createdAt, index: 0 }),
      tradeLedgerEntry({ state: buyer, operationId: input.operationId, itemId: input.listing.itemId, amount: input.listing.quantity, bindRule: input.itemBindRule, createdAt: input.createdAt, index: 1 })
    ];
    const sellerLedgerEntries = [
      tradeLedgerEntry({ state: seller, operationId: input.operationId, itemId: currencyItemId, amount: price - input.tax, bindRule: "unbound", createdAt: input.createdAt, index: 2 })
    ];
    const buyerState = {
      ...cloneState(buyer),
      balances: buyerBalances,
      inventory: buyerInventory,
      ledger: [...buyer.ledger, ...buyerLedgerEntries],
      appliedOperations: [...buyer.appliedOperations, input.operationId]
    };
    const sellerState = {
      ...cloneState(seller),
      balances: sellerBalances,
      ledger: [...seller.ledger, ...sellerLedgerEntries],
      appliedOperations: [...seller.appliedOperations, input.operationId]
    };
    this.states.set(input.buyerRoleId, buyerState);
    this.states.set(input.listing.sellerRoleId, sellerState);
    return {
      ok: true,
      buyerState: cloneState(buyerState),
      sellerState: cloneState(sellerState),
      ledgerEntries: [...buyerLedgerEntries, ...sellerLedgerEntries],
      applied: true
    };
  }
  getOrCreate(roleId) {
    const existing = this.states.get(roleId);
    if (existing) {
      return existing;
    }
    const created = createPlayerAssetState(roleId);
    this.states.set(roleId, created);
    return created;
  }
  persistEquipmentMutation(result) {
    if (!result.ok) {
      return result;
    }
    this.states.set(result.state.roleId, result.state);
    return {
      ...result,
      state: cloneState(result.state),
      ledgerEntries: result.ledgerEntries.map((entry) => ({ ...entry }))
    };
  }
};
function cloneState(state) {
  return {
    roleId: state.roleId,
    balances: { ...state.balances },
    inventory: state.inventory.map((stack) => ({ ...stack })),
    equipment: state.equipment.map((equipment) => ({
      ...equipment,
      affixes: equipment.affixes.map((affix) => ({ ...affix })),
      buildTags: [...equipment.buildTags]
    })),
    ledger: state.ledger.map((entry) => ({ ...entry })),
    appliedOperations: [...state.appliedOperations]
  };
}
function cloneEquipment2(equipment) {
  return {
    ...equipment,
    affixes: equipment.affixes.map((affix) => ({ ...affix })),
    buildTags: [...equipment.buildTags]
  };
}
function removeInventoryAmount(inventory, itemId, amount, requiredBindRule) {
  const stack = inventory.find((item) => item.itemId === itemId && item.amount >= amount && (!requiredBindRule || item.bindRule === requiredBindRule));
  if (!stack) {
    return { ok: false };
  }
  stack.amount -= amount;
  const bindRule = stack.bindRule;
  if (stack.amount === 0) {
    inventory.splice(inventory.indexOf(stack), 1);
  }
  return { ok: true, bindRule };
}
function addInventoryAmount(inventory, reward) {
  const existing = inventory.find((stack) => stack.itemId === reward.itemId && stack.bindRule === reward.bindRule);
  if (existing) {
    existing.amount += reward.amount;
    return;
  }
  inventory.push({ ...reward });
}
function canFitInventory(state, reward) {
  return state.inventory.some((stack) => stack.itemId === reward.itemId && stack.bindRule === reward.bindRule) || state.inventory.length + state.equipment.filter((item) => !item.equipped).length < MVP_INVENTORY_CAPACITY;
}
function hasSufficientBoundStack(state, itemId, amount) {
  return state.inventory.some((stack) => stack.itemId === itemId && stack.bindRule !== "unbound" && stack.amount >= amount);
}
function tradeLedgerEntry(input) {
  return {
    ledgerId: `${input.operationId}:${input.index}`,
    roleId: input.state.roleId,
    source: "trade",
    operationId: input.operationId,
    itemId: input.itemId,
    amount: input.amount,
    bindRule: input.bindRule,
    createdAt: input.createdAt
  };
}
function idempotentTradeAssetResult(state, operationId) {
  return {
    ok: true,
    state: cloneState(state),
    ledgerEntries: state.ledger.filter((entry) => entry.operationId === operationId).map((entry) => ({ ...entry })),
    applied: false
  };
}
function tradeAssetError(errorCode, messageKey) {
  return { ok: false, errorCode, messageKey };
}
function tradeSettlementError(errorCode, messageKey) {
  return { ok: false, errorCode, messageKey };
}
function tradeCurrencyItemId(currency) {
  return currency === "lingshi" ? "item_lingshi" : "xianyu_unbound";
}

// server/runtime/rewardAssets.ts
function toBoundRewards(items) {
  return items.map((item) => ({
    itemId: item.itemId,
    amount: item.amount,
    bindRule: item.bindRule ?? "bound"
  }));
}
function applyRewardAssets(input) {
  if (input.rewards.length === 0) {
    return {
      ok: true,
      data: {
        assetApplied: false,
        ledgerEntries: [],
        assetSnapshot: input.assetStore.getSnapshot(input.roleId)
      }
    };
  }
  const grant = input.assetStore.grantRewards({
    roleId: input.roleId,
    rewards: input.rewards,
    source: input.source,
    operationId: input.operationId,
    createdAt: input.createdAt
  });
  if (!grant.ok) {
    return { ok: false, errorCode: grant.errorCode, messageKey: grant.messageKey };
  }
  return {
    ok: true,
    data: {
      assetApplied: grant.applied,
      ledgerEntries: grant.ledgerEntries,
      assetSnapshot: grant.state
    }
  };
}

// server/cloudfunctions/vip/index.ts
var cloudFunction;
function getCloudFunction() {
  cloudFunction ??= new FakeVipCloudFunction();
  return cloudFunction;
}
async function main(event) {
  return dispatchCloudFunction(getCloudFunction(), event);
}
var FakeVipCloudFunction = class {
  constructor(assetStore = new InMemoryAssetStore()) {
    this.assetStore = assetStore;
  }
  assetStore;
  vipStates = /* @__PURE__ */ new Map();
  dailyClaimDays = /* @__PURE__ */ new Map();
  rechargeRequests = /* @__PURE__ */ new Map();
  claimDailyRequests = /* @__PURE__ */ new Map();
  getState(roleId) {
    let state = this.vipStates.get(roleId);
    if (!state) {
      state = createVipState();
      this.vipStates.set(roleId, state);
    }
    return state;
  }
  getStateForDay(roleId, dayKey) {
    const current = this.getState(roleId);
    const previousDay = this.dailyClaimDays.get(roleId);
    if (previousDay === dayKey) {
      return current;
    }
    const reset = resetDailyClaims(current);
    this.vipStates.set(roleId, reset);
    this.dailyClaimDays.set(roleId, dayKey);
    return reset;
  }
  list(request) {
    const state = this.getState(request.meta.roleId);
    return { ok: true, data: { state, levels: VIP_LEVELS } };
  }
  recharge(request) {
    const requestKey = `${request.meta.roleId}:${request.meta.requestId}:vip-recharge`;
    const existing = this.rechargeRequests.get(requestKey);
    if (existing) {
      if (existing.amount !== request.amount) {
        return { ok: false, errorCode: "ERR_VIP_IDEMPOTENCY_CONFLICT", messageKey: "error.vip_idempotency_conflict" };
      }
      return { ok: true, data: cloneVipRechargeResponse(existing.response) };
    }
    if (!Number.isInteger(request.amount) || request.amount <= 0) {
      return { ok: false, errorCode: "ERR_INVALID_RECHARGE_AMOUNT", messageKey: "error.invalid_recharge_amount" };
    }
    const state = this.getState(request.meta.roleId);
    const result = addRecharge(state, request.amount);
    this.vipStates.set(request.meta.roleId, result.state);
    const response = { state: result.state, vipLevelChanged: result.vipLevelChanged, newVipLevel: result.newVipLevel };
    this.rechargeRequests.set(requestKey, { amount: request.amount, response });
    return { ok: true, data: cloneVipRechargeResponse(response) };
  }
  claimDaily(request) {
    const requestKey = `${request.meta.roleId}:${request.meta.requestId}:vip-daily`;
    const existing = this.claimDailyRequests.get(requestKey);
    if (existing) {
      return { ok: true, data: cloneVipClaimDailyResponse(existing) };
    }
    const dayKey = currentDayKey(request.meta.timestamp);
    const state = this.getStateForDay(request.meta.roleId, dayKey);
    const result = claimDailyRefineStones(state);
    if (result.rewards.length === 0) {
      return { ok: false, errorCode: "ERR_VIP_DAILY_UNAVAILABLE", messageKey: "error.vip_daily_unavailable" };
    }
    const assets = applyRewardAssets({
      assetStore: this.assetStore,
      roleId: request.meta.roleId,
      rewards: toBoundRewards(result.rewards),
      source: "vip",
      operationId: `vip:${request.meta.roleId}:daily:${currentDayKey(request.meta.timestamp)}`,
      createdAt: request.meta.timestamp
    });
    if (!assets.ok || !assets.data) {
      return { ok: false, errorCode: assets.errorCode, messageKey: assets.messageKey };
    }
    this.vipStates.set(request.meta.roleId, result.state);
    const response = { state: result.state, rewards: result.rewards, ...assets.data };
    this.claimDailyRequests.set(requestKey, response);
    return { ok: true, data: cloneVipClaimDailyResponse(response) };
  }
};
function cloneVipRechargeResponse(response) {
  return {
    state: { ...response.state },
    vipLevelChanged: response.vipLevelChanged,
    newVipLevel: response.newVipLevel
  };
}
function cloneVipClaimDailyResponse(response) {
  return {
    state: { ...response.state },
    rewards: response.rewards.map((reward) => ({ ...reward })),
    assetApplied: response.assetApplied,
    ledgerEntries: response.ledgerEntries.map((entry) => ({ ...entry })),
    assetSnapshot: {
      roleId: response.assetSnapshot.roleId,
      balances: { ...response.assetSnapshot.balances },
      inventory: response.assetSnapshot.inventory.map((stack) => ({ ...stack })),
      equipment: response.assetSnapshot.equipment.map((equipment) => ({
        ...equipment,
        affixes: equipment.affixes.map((affix) => ({ ...affix })),
        buildTags: [...equipment.buildTags]
      })),
      ledger: response.assetSnapshot.ledger.map((entry) => ({ ...entry })),
      appliedOperations: [...response.assetSnapshot.appliedOperations]
    }
  };
}
function currentDayKey(timestamp) {
  return new Date(timestamp).toISOString().slice(0, 10);
}
export {
  FakeVipCloudFunction,
  main
};
