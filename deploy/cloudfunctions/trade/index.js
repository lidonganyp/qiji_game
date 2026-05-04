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

// shared/domain/trade.ts
var TRADE_TAX_RATE = 0.05;
var DEFAULT_LISTING_DURATION_MS = 24 * 60 * 60 * 1e3;
var BUY_COOLDOWN_MS = 24 * 60 * 60 * 1e3;
function calculateTradeTax(price) {
  return Math.floor(price * TRADE_TAX_RATE);
}
function getDailyTradeLimit(vipLevel) {
  return 10 + vipLevel;
}
function getDailyListLimit(vipLevel) {
  return 3 + vipLevel;
}
function createTradeListing(listingId, sellerRoleId, itemId, itemName, quantity, price, currency, nowMs) {
  if (!sellerRoleId || !itemId || !itemName) {
    return null;
  }
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return null;
  }
  if (!Number.isInteger(price) || price <= 0) {
    return null;
  }
  return {
    listingId,
    sellerRoleId,
    itemId,
    itemName,
    quantity,
    price,
    currency,
    status: "active",
    listedAt: nowMs,
    expiresAt: nowMs + DEFAULT_LISTING_DURATION_MS
  };
}
function buyFromListing(listing, buyerRoleId) {
  if (!Number.isInteger(listing.quantity) || listing.quantity <= 0 || !Number.isInteger(listing.price) || listing.price <= 0) {
    return { success: false, tax: 0, reason: "invalid_listing" };
  }
  if (listing.status !== "active") {
    return { success: false, tax: 0, reason: "listing_not_active" };
  }
  if (listing.sellerRoleId === buyerRoleId) {
    return { success: false, tax: 0, reason: "cannot_buy_own" };
  }
  const tax = calculateTradeTax(listing.price);
  return { success: true, tax };
}
function cancelListing(listing, requesterRoleId) {
  if (listing.sellerRoleId !== requesterRoleId) {
    return { success: false, reason: "not_owner" };
  }
  if (listing.status !== "active") {
    return { success: false, reason: "listing_not_active" };
  }
  return { success: true };
}
function expireListings(listings, nowMs) {
  return listings.map((l) => {
    if (l.status === "active" && l.expiresAt <= nowMs) {
      return { ...l, status: "expired" };
    }
    return l;
  });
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

// server/cloudfunctions/trade/index.ts
var cloudFunction;
function getCloudFunction() {
  cloudFunction ??= new FakeTradeCloudFunction();
  return cloudFunction;
}
async function main(event) {
  return dispatchCloudFunction(getCloudFunction(), event);
}
var FakeTradeCloudFunction = class {
  constructor(assetStore = new InMemoryAssetStore()) {
    this.assetStore = assetStore;
  }
  assetStore;
  listings = [];
  reservedListings = /* @__PURE__ */ new Map();
  listItemRequests = /* @__PURE__ */ new Map();
  buyRequests = /* @__PURE__ */ new Map();
  cancelRequests = /* @__PURE__ */ new Map();
  nextListingId = 1;
  dailyListCounts = /* @__PURE__ */ new Map();
  dailyBuyCounts = /* @__PURE__ */ new Map();
  vipLevels = /* @__PURE__ */ new Map();
  setVipLevel(roleId, level) {
    this.vipLevels.set(roleId, level);
  }
  list(request) {
    this.expireActiveListings(request.meta.timestamp);
    let filtered = this.listings.filter((l) => l.status === "active");
    if (request.filter?.quality) {
      filtered = filtered.filter((l) => l.itemName.includes(request.filter.quality));
    }
    if (request.filter?.priceMax) {
      filtered = filtered.filter((l) => l.price <= request.filter.priceMax);
    }
    const page = Number.isInteger(request.page) && request.page && request.page > 0 ? request.page : 1;
    const pageSize = Number.isInteger(request.pageSize) && request.pageSize && request.pageSize > 0 ? Math.min(request.pageSize, 100) : 20;
    const start = (page - 1) * pageSize;
    const paged = filtered.slice(start, start + pageSize);
    return { ok: true, data: { listings: paged, total: filtered.length, page } };
  }
  listItem(request) {
    try {
      const requestKey = `${request.meta.roleId}:${request.meta.requestId}:trade-list`;
      const existing = this.listItemRequests.get(requestKey);
      if (existing) {
        if (existing.itemId !== request.itemId || existing.price !== request.price || existing.currency !== request.currency) {
          return { ok: false, errorCode: "ERR_TRADE_IDEMPOTENCY_CONFLICT", messageKey: "error.trade_idempotency_conflict" };
        }
        return { ok: true, data: cloneTradeListItemResponse(existing.response) };
      }
      const vipLevel = this.vipLevels.get(request.meta.roleId) ?? 0;
      const todayKey = `${request.meta.roleId}_${currentDayKey(request.meta.timestamp)}`;
      const currentCount = this.dailyListCounts.get(todayKey) ?? 0;
      if (currentCount >= getDailyListLimit(vipLevel)) {
        return { ok: false, errorCode: "daily_list_limit_reached" };
      }
      if (!Number.isInteger(request.price) || request.price <= 0) {
        return { ok: false, errorCode: "invalid_price" };
      }
      const listingId = `listing_${this.nextListingId++}`;
      const reserved = this.assetStore.reserveTradeItem({
        roleId: request.meta.roleId,
        itemId: request.itemId,
        quantity: 1,
        operationId: `trade:${listingId}:reserve`,
        createdAt: request.meta.timestamp
      });
      if (!reserved.ok) {
        return { ok: false, errorCode: reserved.errorCode, messageKey: reserved.messageKey };
      }
      const listing = createTradeListing(
        listingId,
        request.meta.roleId,
        request.itemId,
        request.itemId,
        1,
        request.price,
        request.currency,
        request.meta.timestamp
      );
      if (!listing) {
        this.assetStore.releaseTradeItem({
          roleId: request.meta.roleId,
          itemId: request.itemId,
          quantity: 1,
          bindRule: "unbound",
          operationId: `trade:${listingId}:reserve-rollback`,
          createdAt: request.meta.timestamp
        });
        return { ok: false, errorCode: "invalid_listing" };
      }
      this.listings.push(listing);
      this.reservedListings.set(listingId, { bindRule: "unbound" });
      this.dailyListCounts.set(todayKey, currentCount + 1);
      const response = {
        listing,
        stallFee: 100,
        assetApplied: reserved.applied,
        ledgerEntries: reserved.ledgerEntries,
        assetSnapshot: reserved.state
      };
      this.listItemRequests.set(requestKey, { itemId: request.itemId, price: request.price, currency: request.currency, response });
      return { ok: true, data: cloneTradeListItemResponse(response) };
    } catch (err) {
      return { ok: false, errorCode: "ERR_INTERNAL" };
    }
  }
  buy(request) {
    try {
      const requestKey = `${request.meta.roleId}:${request.meta.requestId}:trade-buy`;
      const existing = this.buyRequests.get(requestKey);
      if (existing) {
        if (existing.listingId !== request.listingId) {
          return { ok: false, errorCode: "ERR_TRADE_IDEMPOTENCY_CONFLICT", messageKey: "error.trade_idempotency_conflict" };
        }
        return { ok: true, data: cloneTradeBuyResponse(existing.response) };
      }
      const listing = this.listings.find((l) => l.listingId === request.listingId);
      if (!listing) return { ok: false, errorCode: "listing_not_found" };
      const vipLevel = this.vipLevels.get(request.meta.roleId) ?? 0;
      const todayKey = `${request.meta.roleId}_${currentDayKey(request.meta.timestamp)}`;
      const currentCount = this.dailyBuyCounts.get(todayKey) ?? 0;
      if (currentCount >= getDailyTradeLimit(vipLevel)) {
        return { ok: false, errorCode: "daily_buy_limit_reached" };
      }
      const result = buyFromListing(listing, request.meta.roleId);
      if (!result.success) {
        return { ok: false, errorCode: result.reason ?? "buy_failed" };
      }
      const reserved = this.reservedListings.get(listing.listingId);
      if (!reserved) {
        return { ok: false, errorCode: "listing_asset_not_reserved" };
      }
      const settled = this.assetStore.settleTrade({
        listing,
        buyerRoleId: request.meta.roleId,
        tax: result.tax,
        itemBindRule: reserved.bindRule,
        operationId: `trade:${listing.listingId}:settle:${request.meta.roleId}`,
        createdAt: request.meta.timestamp
      });
      if (!settled.ok) {
        return { ok: false, errorCode: settled.errorCode, messageKey: settled.messageKey };
      }
      const idx = this.listings.indexOf(listing);
      this.listings[idx] = { ...listing, status: "sold" };
      this.reservedListings.delete(listing.listingId);
      this.dailyBuyCounts.set(todayKey, currentCount + 1);
      const response = {
        success: true,
        itemId: listing.itemId,
        price: listing.price,
        tax: result.tax,
        buyerAssetSnapshot: settled.buyerState,
        sellerAssetSnapshot: settled.sellerState,
        ledgerEntries: settled.ledgerEntries
      };
      this.buyRequests.set(requestKey, { listingId: request.listingId, response });
      return { ok: true, data: cloneTradeBuyResponse(response) };
    } catch (err) {
      return { ok: false, errorCode: "ERR_INTERNAL" };
    }
  }
  cancel(request) {
    const requestKey = `${request.meta.roleId}:${request.meta.requestId}:trade-cancel`;
    const existing = this.cancelRequests.get(requestKey);
    if (existing) {
      if (existing.listingId !== request.listingId) {
        return { ok: false, errorCode: "ERR_TRADE_IDEMPOTENCY_CONFLICT", messageKey: "error.trade_idempotency_conflict" };
      }
      return { ok: true, data: cloneTradeCancelResponse(existing.response) };
    }
    const listing = this.listings.find((l) => l.listingId === request.listingId);
    if (!listing) return { ok: false, errorCode: "listing_not_found" };
    const result = cancelListing(listing, request.meta.roleId);
    if (!result.success) {
      return { ok: false, errorCode: result.reason ?? "cancel_failed" };
    }
    const reserved = this.reservedListings.get(listing.listingId);
    if (!reserved) {
      return { ok: false, errorCode: "listing_asset_not_reserved" };
    }
    const released = this.assetStore.releaseTradeItem({
      roleId: request.meta.roleId,
      itemId: listing.itemId,
      quantity: listing.quantity,
      bindRule: reserved.bindRule,
      operationId: `trade:${listing.listingId}:cancel`,
      createdAt: request.meta.timestamp
    });
    if (!released.ok) {
      return { ok: false, errorCode: released.errorCode, messageKey: released.messageKey };
    }
    const idx = this.listings.indexOf(listing);
    this.listings[idx] = { ...listing, status: "cancelled" };
    this.reservedListings.delete(listing.listingId);
    const response = {
      success: true,
      itemId: listing.itemId,
      assetApplied: released.applied,
      ledgerEntries: released.ledgerEntries,
      assetSnapshot: released.state
    };
    this.cancelRequests.set(requestKey, { listingId: request.listingId, response });
    return { ok: true, data: cloneTradeCancelResponse(response) };
  }
  expireActiveListings(nowMs) {
    const before = this.listings;
    const after = expireListings(before, nowMs);
    for (let index = 0; index < before.length; index += 1) {
      const previous = before[index];
      const next = after[index];
      if (previous.status !== "active" || next.status !== "expired") {
        continue;
      }
      const reserved = this.reservedListings.get(previous.listingId);
      if (!reserved) {
        continue;
      }
      const released = this.assetStore.releaseTradeItem({
        roleId: previous.sellerRoleId,
        itemId: previous.itemId,
        quantity: previous.quantity,
        bindRule: reserved.bindRule,
        operationId: `trade:${previous.listingId}:expire`,
        createdAt: nowMs
      });
      if (released.ok) {
        this.reservedListings.delete(previous.listingId);
      }
    }
    this.listings = after;
  }
};
function cloneTradeListItemResponse(response) {
  return {
    listing: { ...response.listing },
    stallFee: response.stallFee,
    assetApplied: response.assetApplied,
    ledgerEntries: response.ledgerEntries.map((entry) => ({ ...entry })),
    assetSnapshot: cloneAssetSnapshot(response.assetSnapshot)
  };
}
function cloneTradeBuyResponse(response) {
  return {
    success: response.success,
    itemId: response.itemId,
    price: response.price,
    tax: response.tax,
    buyerAssetSnapshot: cloneAssetSnapshot(response.buyerAssetSnapshot),
    sellerAssetSnapshot: cloneAssetSnapshot(response.sellerAssetSnapshot),
    ledgerEntries: response.ledgerEntries.map((entry) => ({ ...entry }))
  };
}
function cloneTradeCancelResponse(response) {
  return {
    success: response.success,
    itemId: response.itemId,
    assetApplied: response.assetApplied,
    ledgerEntries: response.ledgerEntries.map((entry) => ({ ...entry })),
    assetSnapshot: cloneAssetSnapshot(response.assetSnapshot)
  };
}
function cloneAssetSnapshot(snapshot) {
  return {
    roleId: snapshot.roleId,
    balances: { ...snapshot.balances },
    inventory: snapshot.inventory.map((stack) => ({ ...stack })),
    equipment: snapshot.equipment.map((equipment) => ({
      ...equipment,
      affixes: equipment.affixes.map((affix) => ({ ...affix })),
      buildTags: [...equipment.buildTags]
    })),
    ledger: snapshot.ledger.map((entry) => ({ ...entry })),
    appliedOperations: [...snapshot.appliedOperations]
  };
}
function currentDayKey(timestamp) {
  return new Date(timestamp).toISOString().slice(0, 10);
}
export {
  FakeTradeCloudFunction,
  main
};
