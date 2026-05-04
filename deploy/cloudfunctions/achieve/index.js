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

// shared/domain/achieve.ts
var ACHIEVEMENT_DEFINITIONS = [
  {
    achievementId: "ach_total_chops",
    category: "combat",
    name: "\u780D\u4F10\u5927\u5E08",
    descriptionKey: "ach.total_chops",
    tiers: [
      { tier: 1, targetValue: 1e3, rewards: [{ itemId: "gold_pouch_01", amount: 1 }], titleReward: "\u521D\u5B66\u4E4D\u7EC3" },
      { tier: 2, targetValue: 1e4, rewards: [{ itemId: "gold_pouch_02", amount: 1 }], titleReward: "\u780D\u4F10\u80FD\u624B" },
      { tier: 3, targetValue: 1e5, rewards: [{ itemId: "gold_pouch_03", amount: 1 }], titleReward: "\u780D\u4F10\u5927\u5E08" },
      { tier: 4, targetValue: 1e6, rewards: [{ itemId: "legendary_chest_01", amount: 1 }], titleReward: "\u4F10\u6728\u5929\u5C0A" }
    ],
    isHidden: false
  },
  {
    achievementId: "ach_max_combo",
    category: "combat",
    name: "\u8FDE\u51FB\u81F3\u5C0A",
    descriptionKey: "ach.max_combo",
    tiers: [
      { tier: 1, targetValue: 50, rewards: [{ itemId: "item_refine_stone", amount: 5 }], titleReward: "\u8FDE\u51FB\u65B0\u624B" },
      { tier: 2, targetValue: 100, rewards: [{ itemId: "item_refine_stone", amount: 5 }], titleReward: "\u8FDE\u51FB\u8FBE\u4EBA" },
      { tier: 3, targetValue: 200, rewards: [{ itemId: "item_refine_stone", amount: 5 }], titleReward: "\u8FDE\u51FB\u81F3\u5C0A" }
    ],
    isHidden: false
  },
  {
    achievementId: "ach_dungeon_clears",
    category: "exploration",
    name: "\u526F\u672C\u5F81\u670D\u8005",
    descriptionKey: "ach.dungeon_clears",
    tiers: [
      { tier: 1, targetValue: 10, rewards: [{ itemId: "dungeon_key_01", amount: 3 }] },
      { tier: 2, targetValue: 50, rewards: [{ itemId: "dungeon_key_02", amount: 3 }] },
      { tier: 3, targetValue: 200, rewards: [{ itemId: "dungeon_key_03", amount: 3 }] }
    ],
    isHidden: false
  },
  {
    achievementId: "ach_boss_kills",
    category: "combat",
    name: "BOSS\u730E\u624B",
    descriptionKey: "ach.boss_kills",
    tiers: [
      { tier: 1, targetValue: 5, rewards: [{ itemId: "boss_token_01", amount: 2 }] },
      { tier: 2, targetValue: 25, rewards: [{ itemId: "boss_token_02", amount: 2 }] },
      { tier: 3, targetValue: 100, rewards: [{ itemId: "boss_token_03", amount: 2 }] }
    ],
    isHidden: false
  },
  {
    achievementId: "ach_rebirth_count",
    category: "milestone",
    name: "\u8F6C\u751F\u4E4B\u8DEF",
    descriptionKey: "ach.rebirth_count",
    tiers: [
      { tier: 1, targetValue: 1, rewards: [{ itemId: "rebirth_pill_01", amount: 3 }], titleReward: "\u7B51\u57FA\u4FEE\u58EB" },
      { tier: 2, targetValue: 2, rewards: [{ itemId: "rebirth_pill_02", amount: 3 }], titleReward: "\u91D1\u4E39\u771F\u4EBA" },
      { tier: 3, targetValue: 3, rewards: [{ itemId: "rebirth_pill_03", amount: 3 }], titleReward: "\u5143\u5A74\u8001\u7956" },
      { tier: 4, targetValue: 4, rewards: [{ itemId: "legendary_chest_02", amount: 1 }], titleReward: "\u5316\u795E\u5929\u5C0A" }
    ],
    isHidden: false
  },
  {
    achievementId: "ach_guild_join",
    category: "social",
    name: "\u5B97\u95E8\u5F1F\u5B50",
    descriptionKey: "ach.guild_join",
    tiers: [
      { tier: 1, targetValue: 1, rewards: [{ itemId: "gold_pouch_01", amount: 2 }], titleReward: "\u5B97\u95E8\u5F1F\u5B50" }
    ],
    isHidden: false
  },
  {
    achievementId: "ach_secret_boss",
    category: "hidden",
    name: "???",
    descriptionKey: "ach.secret_boss",
    tiers: [
      { tier: 1, targetValue: 1, rewards: [{ itemId: "legendary_chest_03", amount: 1 }], titleReward: "\u79D8\u5883\u63A2\u7D22\u8005" }
    ],
    isHidden: true
  }
];
var CHECK_IN_REWARDS = [
  { day: 1, rewards: [{ itemId: "gold_pouch_01", amount: 1 }], isSpecial: false },
  { day: 2, rewards: [{ itemId: "item_refine_stone", amount: 3 }], isSpecial: false },
  { day: 3, rewards: [{ itemId: "dungeon_key_01", amount: 1 }], isSpecial: false },
  { day: 4, rewards: [{ itemId: "gold_pouch_02", amount: 1 }], isSpecial: false },
  { day: 5, rewards: [{ itemId: "item_refine_stone", amount: 3 }], isSpecial: false },
  { day: 6, rewards: [{ itemId: "boss_token_01", amount: 1 }], isSpecial: false },
  { day: 7, rewards: [{ itemId: "legendary_chest_01", amount: 1 }], isSpecial: true }
];
var BATTLE_PASS_LEVELS = Array.from({ length: 50 }, (_, i) => {
  const level = i + 1;
  const expRequired = 100 + i * 20;
  return {
    level,
    expRequired,
    freeRewards: level % 5 === 0 ? [{ itemId: "gold_pouch_02", amount: 1 }] : [{ itemId: "gold_pouch_01", amount: 1 }],
    premiumRewards: level % 10 === 0 ? [{ itemId: "legendary_chest_01", amount: 1 }] : level % 5 === 0 ? [{ itemId: "item_refine_stone", amount: 3 }] : [{ itemId: "item_refine_stone", amount: 2 }]
  };
});
function createAchievementState() {
  const achievements = ACHIEVEMENT_DEFINITIONS.map((def) => ({
    achievementId: def.achievementId,
    currentValue: 0,
    completedTiers: [],
    maxTier: def.tiers.length
  }));
  return { achievements, totalPoints: 0 };
}
function createCheckInState(nowMs = 0) {
  return {
    currentDay: 1,
    checkedInDays: [],
    lastCheckInAt: 0,
    cycleStartAt: nowMs
  };
}
function createBattlePassState(seasonId) {
  return {
    currentLevel: 1,
    currentExp: 0,
    hasPremium: false,
    claimedFreeLevels: [],
    claimedPremiumLevels: [],
    seasonId
  };
}
function updateAchievement(state, achievementId, increment) {
  if (!Number.isInteger(increment) || increment <= 0) {
    return { state, newlyCompletedTiers: [] };
  }
  return updateAchievementValue(state, achievementId, increment, "increment");
}
function updateAchievementValue(state, achievementId, value, mode) {
  const idx = state.achievements.findIndex((a) => a.achievementId === achievementId);
  if (idx === -1) return { state, newlyCompletedTiers: [] };
  const achievement = state.achievements[idx];
  const def = ACHIEVEMENT_DEFINITIONS.find((d) => d.achievementId === achievementId);
  if (!def) return { state, newlyCompletedTiers: [] };
  const newValue = mode === "increment" ? achievement.currentValue + value : Math.max(achievement.currentValue, value);
  const newlyCompletedTiers = [];
  for (const tier of def.tiers) {
    if (!achievement.completedTiers.includes(tier.tier) && newValue >= tier.targetValue) {
      newlyCompletedTiers.push(tier.tier);
    }
  }
  const newAchievements = [...state.achievements];
  newAchievements[idx] = {
    ...achievement,
    currentValue: newValue,
    completedTiers: [.../* @__PURE__ */ new Set([...achievement.completedTiers, ...newlyCompletedTiers])]
  };
  return {
    state: { ...state, achievements: newAchievements, totalPoints: state.totalPoints + newlyCompletedTiers.length * 10 },
    newlyCompletedTiers
  };
}
function checkIn(state, nowMs) {
  const lastCheckIn = new Date(state.lastCheckInAt);
  const now = new Date(nowMs);
  const isNewDay = lastCheckIn.getDate() !== now.getDate() || lastCheckIn.getMonth() !== now.getMonth() || lastCheckIn.getFullYear() !== now.getFullYear();
  if (!isNewDay && state.lastCheckInAt > 0) {
    return { state, reward: null };
  }
  const nextDay = state.currentDay <= 7 ? state.currentDay : 1;
  const reward = CHECK_IN_REWARDS.find((r) => r.day === nextDay) ?? null;
  const newState = {
    currentDay: nextDay >= 7 ? 1 : nextDay + 1,
    checkedInDays: [...state.checkedInDays, nextDay],
    lastCheckInAt: nowMs,
    cycleStartAt: nextDay === 1 ? nowMs : state.cycleStartAt
  };
  return { state: newState, reward };
}
function addBattlePassExp(state, exp) {
  if (!Number.isInteger(exp) || exp <= 0) {
    return { state, newUnlocks: [] };
  }
  let currentExp = state.currentExp + exp;
  let currentLevel = state.currentLevel;
  const newUnlocks = [];
  while (currentLevel <= BATTLE_PASS_LEVELS.length) {
    const levelDef = BATTLE_PASS_LEVELS[currentLevel - 1];
    if (currentExp >= levelDef.expRequired) {
      currentExp -= levelDef.expRequired;
      currentLevel += 1;
      newUnlocks.push(levelDef);
    } else {
      break;
    }
  }
  return {
    state: { ...state, currentLevel: Math.min(currentLevel, BATTLE_PASS_LEVELS.length), currentExp },
    newUnlocks
  };
}
function claimBattlePassReward(state, level, passType) {
  const levelDef = BATTLE_PASS_LEVELS[level - 1];
  if (!levelDef || level > state.currentLevel) {
    return { state, rewards: [] };
  }
  if (passType === "free") {
    if (state.claimedFreeLevels.includes(level)) return { state, rewards: [] };
    return {
      state: { ...state, claimedFreeLevels: [...state.claimedFreeLevels, level] },
      rewards: levelDef.freeRewards
    };
  }
  if (!state.hasPremium) return { state, rewards: [] };
  if (state.claimedPremiumLevels.includes(level)) return { state, rewards: [] };
  return {
    state: { ...state, claimedPremiumLevels: [...state.claimedPremiumLevels, level] },
    rewards: levelDef.premiumRewards
  };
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

// server/cloudfunctions/achieve/index.ts
var cloudFunction;
function getCloudFunction() {
  cloudFunction ??= new FakeAchieveCloudFunction();
  return cloudFunction;
}
async function main(event) {
  return dispatchCloudFunction(getCloudFunction(), event);
}
var FakeAchieveCloudFunction = class {
  constructor(assetStore = new InMemoryAssetStore()) {
    this.assetStore = assetStore;
  }
  assetStore;
  achieveStates = /* @__PURE__ */ new Map();
  checkInStates = /* @__PURE__ */ new Map();
  battlePassStates = /* @__PURE__ */ new Map();
  achievementUpdateRequests = /* @__PURE__ */ new Map();
  battlePassExpRequests = /* @__PURE__ */ new Map();
  checkInRequests = /* @__PURE__ */ new Map();
  battlePassClaimRequests = /* @__PURE__ */ new Map();
  updateAchievement(request) {
    const roleId = request.meta.roleId;
    const requestKey = `${roleId}:${request.meta.requestId}:achievement-update`;
    const existing = this.achievementUpdateRequests.get(requestKey);
    if (existing) {
      if (existing.achievementId !== request.achievementId || existing.increment !== request.increment) {
        return { ok: false, errorCode: "ERR_ACHIEVEMENT_IDEMPOTENCY_CONFLICT", messageKey: "error.achievement_idempotency_conflict" };
      }
      return { ok: true, data: cloneAchievementUpdateResponse(existing.response) };
    }
    if (!Number.isInteger(request.increment) || request.increment <= 0) {
      return { ok: false, errorCode: "ERR_INVALID_ACHIEVEMENT_INCREMENT", messageKey: "error.invalid_achievement_increment" };
    }
    const state = this.ensureAchieveState(roleId);
    const result = updateAchievement(state, request.achievementId, request.increment);
    const rewards = result.newlyCompletedTiers.map((tier) => {
      const def = ACHIEVEMENT_DEFINITIONS.find((d) => d.achievementId === request.achievementId);
      const tierDef = def?.tiers.find((t) => t.tier === tier);
      return {
        tier,
        items: tierDef?.rewards ?? [],
        title: tierDef?.titleReward
      };
    });
    const achievement = result.state.achievements.find((a) => a.achievementId === request.achievementId);
    if (!achievement) {
      return { ok: false, errorCode: "ERR_ACHIEVEMENT_NOT_FOUND", messageKey: "error.achievement_not_found" };
    }
    const flatRewards = toBoundRewards(rewards.flatMap((reward) => reward.items));
    const assets = applyRewardAssets({
      assetStore: this.assetStore,
      roleId,
      rewards: flatRewards,
      source: "achieve",
      operationId: `achieve:${request.achievementId}:${result.newlyCompletedTiers.join(",") || "progress"}`,
      createdAt: request.meta.timestamp
    });
    if (!assets.ok || !assets.data) {
      return { ok: false, errorCode: assets.errorCode, messageKey: assets.messageKey };
    }
    const response = {
      achievement,
      newlyCompletedTiers: result.newlyCompletedTiers,
      rewards,
      ...assets.data
    };
    this.achieveStates.set(roleId, result.state);
    this.achievementUpdateRequests.set(requestKey, { achievementId: request.achievementId, increment: request.increment, response });
    return { ok: true, data: cloneAchievementUpdateResponse(response) };
  }
  doCheckIn(request) {
    const roleId = request.meta.roleId;
    const requestKey = `${roleId}:${request.meta.requestId}:check-in`;
    const existing = this.checkInRequests.get(requestKey);
    if (existing) {
      return { ok: true, data: cloneCheckInResponse(existing) };
    }
    const state = this.ensureCheckInState(roleId);
    const result = checkIn(state, request.meta.timestamp);
    if (!result.reward) {
      return { ok: false, errorCode: "ERR_ALREADY_CHECKED_IN", messageKey: "error.already_checked_in" };
    }
    const assets = applyRewardAssets({
      assetStore: this.assetStore,
      roleId,
      rewards: toBoundRewards(result.reward.rewards),
      source: "achieve",
      operationId: `achieve:checkin:${roleId}:${result.reward.day}:${currentDayKey(request.meta.timestamp)}`,
      createdAt: request.meta.timestamp
    });
    if (!assets.ok || !assets.data) {
      return { ok: false, errorCode: assets.errorCode, messageKey: assets.messageKey };
    }
    this.checkInStates.set(roleId, result.state);
    const response = {
      day: result.reward.day,
      rewards: result.reward.rewards,
      isSpecial: result.reward.isSpecial,
      nextDay: result.state.currentDay,
      ...assets.data
    };
    this.checkInRequests.set(requestKey, response);
    return {
      ok: true,
      data: cloneCheckInResponse(response)
    };
  }
  addBattlePassExp(request) {
    const roleId = request.meta.roleId;
    const requestKey = `${roleId}:${request.meta.requestId}:battle-pass-exp`;
    const existing = this.battlePassExpRequests.get(requestKey);
    if (existing) {
      if (existing.exp !== request.exp) {
        return { ok: false, errorCode: "ERR_BP_IDEMPOTENCY_CONFLICT", messageKey: "error.bp_idempotency_conflict" };
      }
      return { ok: true, data: cloneBattlePassExpResponse(existing.response) };
    }
    if (!Number.isInteger(request.exp) || request.exp <= 0) {
      return { ok: false, errorCode: "ERR_INVALID_BP_EXP", messageKey: "error.invalid_bp_exp" };
    }
    const state = this.ensureBattlePassState(roleId);
    const previousLevel = state.currentLevel;
    const result = addBattlePassExp(state, request.exp);
    this.battlePassStates.set(roleId, result.state);
    const response = {
      previousLevel,
      newLevel: result.state.currentLevel,
      currentExp: result.state.currentExp,
      newUnlocks: result.newUnlocks
    };
    this.battlePassExpRequests.set(requestKey, { exp: request.exp, response });
    return { ok: true, data: cloneBattlePassExpResponse(response) };
  }
  claimBattlePass(request) {
    const roleId = request.meta.roleId;
    const requestKey = `${roleId}:${request.meta.requestId}:battle-pass-claim`;
    const existing = this.battlePassClaimRequests.get(requestKey);
    if (existing) {
      if (existing.level !== request.level || existing.passType !== request.passType) {
        return { ok: false, errorCode: "ERR_BP_IDEMPOTENCY_CONFLICT", messageKey: "error.bp_idempotency_conflict" };
      }
      return { ok: true, data: cloneBattlePassClaimResponse(existing.response) };
    }
    const state = this.ensureBattlePassState(roleId);
    const result = claimBattlePassReward(state, request.level, request.passType);
    if (result.rewards.length === 0) {
      return { ok: false, errorCode: "ERR_BP_ALREADY_CLAIMED", messageKey: "error.bp_already_claimed" };
    }
    const assets = applyRewardAssets({
      assetStore: this.assetStore,
      roleId,
      rewards: toBoundRewards(result.rewards),
      source: "achieve",
      operationId: `achieve:battle-pass:${state.seasonId}:${request.level}:${request.passType}`,
      createdAt: request.meta.timestamp
    });
    if (!assets.ok || !assets.data) {
      return { ok: false, errorCode: assets.errorCode, messageKey: assets.messageKey };
    }
    this.battlePassStates.set(roleId, result.state);
    const response = {
      level: request.level,
      passType: request.passType,
      rewards: result.rewards,
      ...assets.data
    };
    this.battlePassClaimRequests.set(requestKey, { level: request.level, passType: request.passType, response });
    return {
      ok: true,
      data: cloneBattlePassClaimResponse(response)
    };
  }
  ensureAchieveState(roleId) {
    if (!this.achieveStates.has(roleId)) {
      this.achieveStates.set(roleId, createAchievementState());
    }
    return this.achieveStates.get(roleId);
  }
  ensureCheckInState(roleId) {
    if (!this.checkInStates.has(roleId)) {
      this.checkInStates.set(roleId, createCheckInState());
    }
    return this.checkInStates.get(roleId);
  }
  ensureBattlePassState(roleId) {
    if (!this.battlePassStates.has(roleId)) {
      this.battlePassStates.set(roleId, createBattlePassState("season_001"));
    }
    return this.battlePassStates.get(roleId);
  }
};
function cloneAchievementUpdateResponse(response) {
  return {
    achievement: {
      ...response.achievement,
      completedTiers: [...response.achievement.completedTiers]
    },
    newlyCompletedTiers: [...response.newlyCompletedTiers],
    rewards: response.rewards.map((reward) => ({
      ...reward,
      items: reward.items.map((item) => ({ ...item }))
    })),
    assetApplied: response.assetApplied,
    ledgerEntries: response.ledgerEntries.map((entry) => ({ ...entry })),
    assetSnapshot: cloneAssetSnapshot(response.assetSnapshot)
  };
}
function cloneCheckInResponse(response) {
  return {
    day: response.day,
    rewards: response.rewards.map((reward) => ({ ...reward })),
    isSpecial: response.isSpecial,
    nextDay: response.nextDay,
    assetApplied: response.assetApplied,
    ledgerEntries: response.ledgerEntries.map((entry) => ({ ...entry })),
    assetSnapshot: cloneAssetSnapshot(response.assetSnapshot)
  };
}
function cloneBattlePassClaimResponse(response) {
  return {
    level: response.level,
    passType: response.passType,
    rewards: response.rewards.map((reward) => ({ ...reward })),
    assetApplied: response.assetApplied,
    ledgerEntries: response.ledgerEntries.map((entry) => ({ ...entry })),
    assetSnapshot: cloneAssetSnapshot(response.assetSnapshot)
  };
}
function cloneBattlePassExpResponse(response) {
  return {
    previousLevel: response.previousLevel,
    newLevel: response.newLevel,
    currentExp: response.currentExp,
    newUnlocks: response.newUnlocks.map((unlock) => ({
      ...unlock,
      freeRewards: unlock.freeRewards.map((reward) => ({ ...reward })),
      premiumRewards: unlock.premiumRewards.map((reward) => ({ ...reward }))
    }))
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
  FakeAchieveCloudFunction,
  main
};
