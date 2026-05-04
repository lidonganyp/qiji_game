// server/cloudfunctions/dungeon/index.ts
import cloud from "wx-server-sdk";
import { randomUUID } from "node:crypto";

// shared/domain/dungeon.ts
var LAYER_BONUS = {
  I: 0,
  II: 5,
  III: 10,
  IV: 20,
  V: 35,
  VI: 55,
  VII: 80
};
function calculateDungeonScore(input) {
  const timeRatio = Math.max(0, 1 - input.timeElapsedSec / input.maxTimeSec);
  const timeScore = Math.floor(timeRatio * 50);
  const deathPenalty = input.deaths * 10;
  const comboRatio = Math.min(1, input.comboPeak / input.comboThreshold);
  const comboScore = Math.floor(comboRatio * 30);
  const layerBonus = LAYER_BONUS[input.layer] ?? 0;
  const totalScore = Math.max(0, timeScore - deathPenalty + comboScore + layerBonus);
  let grade;
  if (totalScore >= 90) grade = "S";
  else if (totalScore >= 70) grade = "A";
  else if (totalScore >= 50) grade = "B";
  else grade = "C";
  return {
    grade,
    score: totalScore,
    breakdown: {
      timeScore,
      deathPenalty,
      comboScore,
      layerBonus
    }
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
function assetGrantError(state, errorCode, messageKey) {
  return { ok: false, state, applied: false, ledgerEntries: [], errorCode, messageKey };
}
function assertPositiveInteger(amount, itemId) {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error(`reward amount must be a positive integer: ${itemId}`);
  }
}

// server/cloudfunctions/dungeon/index.ts
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
var db = cloud.database();
var GAME_DAY_TIMEZONE_OFFSET_MS = 8 * 60 * 60 * 1e3;
var DAY_MS = 24 * 60 * 60 * 1e3;
var MVP_CURRENCY_ITEM_IDS = ["item_lingshi"];
async function main(event, context) {
  const { OPENID } = cloud.getWXContext();
  const { action, data } = event;
  switch (action) {
    case "enter":
      return handleEnter(OPENID, data);
    case "complete":
      return handleComplete(OPENID, data);
    case "abandon":
      return handleAbandon(OPENID, data);
    case "dailyLimit":
      return handleDailyLimit(OPENID, data);
    default:
      return { success: false, reason: "unknown_action" };
  }
}
async function handleEnter(openid, req) {
  if (!isValidDungeonEnter(req)) {
    return { success: false, reason: "invalid_request" };
  }
  const playerDoc = await db.collection("players").where({ openid }).get();
  if (playerDoc.data.length === 0) {
    return { success: false, reason: "player_not_found" };
  }
  const player = playerDoc.data[0];
  const dungeonConfigDoc = await db.collection("dungeon_config").where({ dungeonId: req.dungeonId }).get();
  if (dungeonConfigDoc.data.length === 0) {
    return { success: false, reason: "dungeon_not_found" };
  }
  const config = dungeonConfigDoc.data[0];
  const now = Date.now();
  const gameDay = getGameDay(now);
  const dailyLimit = (config.dailyLimit ?? 0) + (player.isVip ? config.vipExtraLimit ?? 0 : 0);
  if (dailyLimit <= 0) {
    return { success: false, reason: "daily_limit_reached" };
  }
  const sessionId = `ds_${randomUUID()}`;
  const session = {
    sessionId,
    roleId: player.roleId,
    dungeonId: req.dungeonId,
    layer: req.layer,
    enteredAt: now,
    status: "in_progress",
    deaths: 0,
    comboPeak: 0
  };
  return db.runTransaction(async (transaction) => {
    const counterRef = transaction.collection("dungeon_daily_limits").doc(dailyCounterDocId(player.roleId, req.dungeonId, gameDay.key));
    const counter = await getOptionalDoc(counterRef);
    const used = Number(counter?.used ?? 0);
    if (used >= dailyLimit) {
      return { success: false, reason: "daily_limit_reached" };
    }
    await counterRef.set({
      data: {
        roleId: player.roleId,
        dungeonId: req.dungeonId,
        gameDay: gameDay.key,
        dayStartAt: gameDay.startAt,
        used: used + 1,
        limit: dailyLimit,
        updatedAt: now
      }
    });
    await transaction.collection("dungeon_sessions").add({ data: session });
    return { success: true, sessionId };
  });
}
async function handleComplete(openid, req) {
  if (!isValidDungeonComplete(req)) {
    return { success: false, reason: "invalid_request" };
  }
  const playerDoc = await db.collection("players").where({ openid }).get();
  if (playerDoc.data.length === 0) {
    return { success: false, reason: "player_not_found" };
  }
  const player = playerDoc.data[0];
  const dungeonConfigDoc = await db.collection("dungeon_config").where({ dungeonId: req.dungeonId }).get();
  if (dungeonConfigDoc.data.length === 0) {
    return { success: false, reason: "dungeon_not_found" };
  }
  const config = dungeonConfigDoc.data[0];
  const sessionDoc = await db.collection("dungeon_sessions").where({ sessionId: req.sessionId, roleId: player.roleId, dungeonId: req.dungeonId }).limit(1).get();
  if (sessionDoc.data.length === 0) {
    return { success: false, reason: "session_not_found" };
  }
  const existingSession = sessionDoc.data[0];
  if (existingSession.status === "completed" && existingSession.result) {
    return {
      success: true,
      sessionId: existingSession.sessionId,
      grade: existingSession.result.grade,
      score: existingSession.result.score,
      breakdown: existingSession.result.breakdown,
      rewards: existingSession.result.rewards,
      assetApplied: existingSession.result.assetApplied,
      ledgerEntries: existingSession.result.ledgerEntries,
      assetSnapshot: existingSession.result.assetSnapshot
    };
  }
  if (existingSession.status !== "in_progress") {
    return { success: false, reason: "session_not_in_progress" };
  }
  const now = Date.now();
  const serverElapsedSec = Math.max(1, Math.floor((now - existingSession.enteredAt) / 1e3));
  const maxTimeSec = config.durationSec ?? 480;
  if (serverElapsedSec > maxTimeSec + 60) {
    await db.collection("dungeon_sessions").doc(existingSession._id).update({ data: { status: "failed" } });
    return { success: false, reason: "session_expired" };
  }
  const scoreInput = {
    timeElapsedSec: serverElapsedSec,
    maxTimeSec,
    deaths: existingSession.deaths ?? 0,
    comboPeak: existingSession.comboPeak ?? 0,
    comboThreshold: 50,
    layer: existingSession.layer
  };
  const scoreResult = calculateDungeonScore(scoreInput);
  const gradeRewards = {
    S: [{ itemId: "item_refine_stone", amount: 10, bindRule: "bound" }, { itemId: "orange_equip_fragment", amount: 2, bindRule: "bound" }],
    A: [{ itemId: "item_refine_stone", amount: 6, bindRule: "bound" }, { itemId: "purple_equip_fragment", amount: 2, bindRule: "bound" }],
    B: [{ itemId: "item_refine_stone", amount: 3, bindRule: "bound" }, { itemId: "purple_equip_fragment", amount: 1, bindRule: "bound" }],
    C: [{ itemId: "item_refine_stone", amount: 1, bindRule: "bound" }]
  };
  const rewards = gradeRewards[scoreResult.grade];
  const result = await db.runTransaction(async (transaction) => {
    const sessionRef = transaction.collection("dungeon_sessions").doc(existingSession._id);
    const latestSessionDoc = await sessionRef.get();
    const latestSession = latestSessionDoc.data;
    if (latestSession.status === "completed" && latestSession.result) {
      return latestSession.result;
    }
    if (latestSession.status !== "in_progress") {
      return null;
    }
    const assetRef = transaction.collection("player_assets").doc(assetDocId(player.roleId));
    const assetState = await getPersistentAssetState(assetRef, player.roleId);
    const grant = grantRewards({
      state: assetState,
      rewards,
      source: "dungeon",
      operationId: `dungeon:${existingSession.sessionId}:complete`,
      createdAt: now,
      currencyItemIds: MVP_CURRENCY_ITEM_IDS
    });
    if (!grant.ok) {
      return { errorCode: grant.errorCode, messageKey: grant.messageKey };
    }
    const completeResult = {
      grade: scoreResult.grade,
      score: scoreResult.score,
      breakdown: scoreResult.breakdown,
      rewards,
      assetApplied: grant.applied,
      ledgerEntries: grant.ledgerEntries,
      assetSnapshot: grant.state
    };
    await assetRef.set({ data: grant.state });
    await sessionRef.update({ data: { status: "completed", result: completeResult } });
    return completeResult;
  });
  if (!result) {
    return { success: false, reason: "session_not_in_progress" };
  }
  if ("errorCode" in result) {
    return { success: false, reason: result.errorCode, messageKey: result.messageKey };
  }
  return toDungeonCompleteResponse(existingSession.sessionId, result);
}
var FakeDungeonCloudFunction = class {
  constructor(assetStore = new InMemoryDungeonAssetStore()) {
    this.assetStore = assetStore;
  }
  assetStore;
  runs = /* @__PURE__ */ new Map();
  enter(request) {
    const layer = request.layer ?? "I";
    const durationSec = 480;
    const runId = `${request.meta.roleId}:${request.dungeonType}:${request.meta.requestId}`;
    this.runs.set(runId, {
      runId,
      roleId: request.meta.roleId,
      dungeonType: request.dungeonType,
      layer,
      durationSec,
      enteredAt: request.meta.timestamp,
      status: "in_progress",
      comboPeak: 0,
      deaths: 0
    });
    return {
      ok: true,
      data: {
        runId,
        dungeonType: request.dungeonType,
        layer,
        durationSec,
        bossInfo: { bossId: `${request.dungeonType}_boss`, name: "Dungeon Boss", level: 1 },
        availableStrategies: ["steady", "burst", "qi_save"]
      }
    };
  }
  action(request) {
    const run = this.runs.get(request.runId);
    if (!run || run.roleId !== request.meta.roleId) {
      return { ok: false, errorCode: "ERR_DUNGEON_RUN_MISSING", messageKey: "error.dungeon_run_missing" };
    }
    if (run.status !== "in_progress") {
      return { ok: false, errorCode: "ERR_DUNGEON_RUN_COMPLETED", messageKey: "error.dungeon_run_completed" };
    }
    run.comboPeak = Math.min(100, run.comboPeak + (request.action === "combo" ? 20 : 10));
    const elapsedSec = Math.max(1, Math.floor((request.meta.timestamp - run.enteredAt) / 1e3));
    return {
      ok: true,
      data: {
        runId: request.runId,
        phase: "combat",
        progress: Math.min(100, run.comboPeak),
        comboCount: run.comboPeak,
        deaths: run.deaths,
        timeElapsedSec: elapsedSec,
        events: [{ eventType: "action", messageKey: `dungeon.action.${request.action}` }]
      }
    };
  }
  complete(request) {
    const run = this.runs.get(request.runId);
    if (!run || run.roleId !== request.meta.roleId) {
      return { ok: false, errorCode: "ERR_DUNGEON_RUN_MISSING", messageKey: "error.dungeon_run_missing" };
    }
    if (run.status === "completed" && run.result) {
      return { ok: true, data: run.result };
    }
    const elapsedSec = Math.max(1, Math.floor((request.meta.timestamp - run.enteredAt) / 1e3));
    const score = calculateDungeonScore({
      timeElapsedSec: elapsedSec,
      maxTimeSec: run.durationSec,
      deaths: run.deaths,
      comboPeak: run.comboPeak,
      comboThreshold: 50,
      layer: run.layer
    });
    const rewards = resolveDungeonRewards(score.grade);
    const grant = this.assetStore.grantRewards({
      roleId: request.meta.roleId,
      rewards,
      operationId: `dungeon:${run.runId}:complete`,
      createdAt: request.meta.timestamp
    });
    if (!grant.ok) {
      return { ok: false, errorCode: grant.errorCode, messageKey: grant.messageKey };
    }
    run.status = "completed";
    run.result = {
      runId: run.runId,
      grade: score.grade,
      rewards,
      assetApplied: grant.applied,
      ledgerEntries: grant.ledgerEntries,
      assetSnapshot: grant.state,
      score: score.score
    };
    return { ok: true, data: run.result };
  }
};
function isValidDungeonEnter(req) {
  return typeof req?.dungeonId === "string" && req.dungeonId.length > 0 && isDungeonLayer(req.layer);
}
function isValidDungeonComplete(req) {
  return typeof req?.dungeonId === "string" && req.dungeonId.length > 0 && typeof req.sessionId === "string" && req.sessionId.length > 0;
}
function isDungeonLayer(layer) {
  return ["I", "II", "III", "IV", "V", "VI", "VII"].includes(layer);
}
function resolveDungeonRewards(grade) {
  const gradeRewards = {
    S: [{ itemId: "item_refine_stone", amount: 10, bindRule: "bound" }, { itemId: "orange_equip_fragment", amount: 2, bindRule: "bound" }],
    A: [{ itemId: "item_refine_stone", amount: 6, bindRule: "bound" }, { itemId: "purple_equip_fragment", amount: 2, bindRule: "bound" }],
    B: [{ itemId: "item_refine_stone", amount: 3, bindRule: "bound" }, { itemId: "purple_equip_fragment", amount: 1, bindRule: "bound" }],
    C: [{ itemId: "item_refine_stone", amount: 1, bindRule: "bound" }]
  };
  return gradeRewards[grade];
}
async function handleAbandon(openid, data) {
  const playerDoc = await db.collection("players").where({ openid }).get();
  if (playerDoc.data.length === 0) {
    return { success: false, reason: "player_not_found" };
  }
  const player = playerDoc.data[0];
  const sessionDoc = await db.collection("dungeon_sessions").where({ sessionId: data.sessionId, roleId: player.roleId }).get();
  if (sessionDoc.data.length === 0) {
    return { success: false, reason: "session_not_found" };
  }
  const session = sessionDoc.data[0];
  if (session.status !== "in_progress") {
    return { success: true, status: session.status };
  }
  const updateQuery = db.collection("dungeon_sessions").where({ _id: session._id, status: "in_progress" });
  const updateResult = await updateQuery.update({
    data: { status: "abandoned" }
  });
  if ((updateResult.stats?.updated ?? 0) !== 1) {
    return { success: false, reason: "session_not_in_progress" };
  }
  return { success: true };
}
async function handleDailyLimit(openid, req) {
  const playerDoc = await db.collection("players").where({ openid }).get();
  if (playerDoc.data.length === 0) {
    return { success: false, reason: "player_not_found" };
  }
  const player = playerDoc.data[0];
  const dungeonConfigDoc = await db.collection("dungeon_config").where({ dungeonId: req.dungeonId }).get();
  if (dungeonConfigDoc.data.length === 0) {
    return { success: false, reason: "dungeon_not_found" };
  }
  const config = dungeonConfigDoc.data[0];
  const gameDay = getGameDay(Date.now());
  const counterDoc = await getOptionalDoc(
    db.collection("dungeon_daily_limits").doc(dailyCounterDocId(player.roleId, req.dungeonId, gameDay.key))
  );
  const used = Number(counterDoc?.used ?? 0);
  const dailyLimit = (config.dailyLimit ?? 0) + (player.isVip ? config.vipExtraLimit ?? 0 : 0);
  return {
    success: true,
    used,
    limit: dailyLimit,
    remaining: Math.max(0, dailyLimit - used)
  };
}
function toDungeonCompleteResponse(sessionId, result) {
  return {
    success: true,
    sessionId,
    grade: result.grade,
    score: result.score,
    breakdown: result.breakdown,
    rewards: result.rewards,
    assetApplied: result.assetApplied,
    ledgerEntries: result.ledgerEntries,
    assetSnapshot: result.assetSnapshot
  };
}
function getGameDay(now) {
  const dayIndex = Math.floor((now + GAME_DAY_TIMEZONE_OFFSET_MS) / DAY_MS);
  const startAt = dayIndex * DAY_MS - GAME_DAY_TIMEZONE_OFFSET_MS;
  return { key: new Date(startAt + GAME_DAY_TIMEZONE_OFFSET_MS).toISOString().slice(0, 10), startAt };
}
function dailyCounterDocId(roleId, dungeonId, gameDay) {
  return [roleId, dungeonId, gameDay].map(encodeURIComponent).join("_");
}
function assetDocId(roleId) {
  return encodeURIComponent(roleId);
}
async function getPersistentAssetState(assetRef, roleId) {
  const existing = await getOptionalDoc(assetRef);
  return existing ?? createPlayerAssetState(roleId);
}
function isDocumentNotFoundError(error) {
  const candidate = error;
  const code = String(candidate.code ?? candidate.errCode ?? "").toLowerCase();
  const message = String(candidate.message ?? "").toLowerCase();
  return code === "database_document_not_exist" || code === "document_not_found" || message.includes("document not exist") || message.includes("document not found");
}
async function getOptionalDoc(docRef) {
  try {
    const doc = await docRef.get();
    return doc.data;
  } catch (error) {
    if (isDocumentNotFoundError(error)) {
      return null;
    }
    throw error;
  }
}
var InMemoryDungeonAssetStore = class {
  states = /* @__PURE__ */ new Map();
  grantRewards(input) {
    const current = this.states.get(input.roleId) ?? createPlayerAssetState(input.roleId);
    const result = grantRewards({
      state: current,
      rewards: input.rewards,
      source: "dungeon",
      operationId: input.operationId,
      createdAt: input.createdAt,
      currencyItemIds: MVP_CURRENCY_ITEM_IDS
    });
    if (result.ok) {
      this.states.set(input.roleId, result.state);
    }
    return result;
  }
};
export {
  FakeDungeonCloudFunction,
  isDocumentNotFoundError,
  main
};
