import cloud from "wx-server-sdk";
import { randomUUID } from "node:crypto";
import type {
  DungeonActionRequest,
  DungeonActionResult,
  DungeonCompleteRequest as SharedDungeonCompleteRequest,
  DungeonCompleteResponse,
  DungeonEnterRequest as SharedDungeonEnterRequest,
  DungeonEnterResponse,
  DungeonGrade,
  DungeonLayer,
  DungeonType
} from "../../../shared/types/dungeon.types.js";
import { calculateDungeonScore, type DungeonScoreInput } from "../../../shared/domain/dungeon.js";
import { createPlayerAssetState, grantRewards } from "../../../shared/domain/assets.js";
import type { ApiResult } from "../../../shared/types/api.types.js";
import type { PlayerAssetState } from "../../../shared/types/asset.types.js";

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV as unknown as string });
const db = cloud.database();
const GAME_DAY_TIMEZONE_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MVP_CURRENCY_ITEM_IDS = ["item_lingshi"];

interface DungeonEnterRequest {
  dungeonId: string;
  layer: string;
}

interface DungeonCompleteRequest {
  dungeonId: string;
  sessionId: string;
}

interface DungeonSession {
  sessionId: string;
  roleId: string;
  dungeonId: string;
  layer: string;
  enteredAt: number;
  status: "in_progress" | "completed" | "failed" | "abandoned";
  deaths?: number;
  comboPeak?: number;
  result?: DungeonCompleteResult;
}

interface DungeonCompleteResult {
  grade: DungeonGrade;
  score: number;
  breakdown: {
    timeScore: number;
    deathPenalty: number;
    comboScore: number;
    layerBonus: number;
  };
  rewards: DungeonCompleteResponse["rewards"];
  assetApplied: boolean;
  ledgerEntries: DungeonCompleteResponse["ledgerEntries"];
  assetSnapshot: DungeonCompleteResponse["assetSnapshot"];
}

interface ConditionalUpdateQuery {
  update(input: { data: Record<string, unknown> }): Promise<{ stats?: { updated?: number } }>;
}

export async function main(event: { action: string; data: any }, context: any) {
  const { OPENID } = cloud.getWXContext();
  const { action, data } = event;

  switch (action) {
    case "enter":
      return handleEnter(OPENID, data as DungeonEnterRequest);
    case "complete":
      return handleComplete(OPENID, data as DungeonCompleteRequest);
    case "abandon":
      return handleAbandon(OPENID, data);
    case "dailyLimit":
      return handleDailyLimit(OPENID, data as DungeonEnterRequest);
    default:
      return { success: false, reason: "unknown_action" };
  }
}

async function handleEnter(openid: string, req: DungeonEnterRequest) {
  if (!isValidDungeonEnter(req)) {
    return { success: false, reason: "invalid_request" };
  }

  const playerDoc = await db.collection("players").where({ openid }).get();
  if (playerDoc.data.length === 0) {
    return { success: false, reason: "player_not_found" };
  }
  const player = playerDoc.data[0];

  const dungeonConfigDoc = await db.collection("dungeon_config")
    .where({ dungeonId: req.dungeonId })
    .get();

  if (dungeonConfigDoc.data.length === 0) {
    return { success: false, reason: "dungeon_not_found" };
  }

  const config = dungeonConfigDoc.data[0];
  const now = Date.now();
  const gameDay = getGameDay(now);
  const dailyLimit = (config.dailyLimit ?? 0) + (player.isVip ? (config.vipExtraLimit ?? 0) : 0);
  if (dailyLimit <= 0) {
    return { success: false, reason: "daily_limit_reached" };
  }

  const sessionId = `ds_${randomUUID()}`;
  const session: DungeonSession = {
    sessionId,
    roleId: player.roleId,
    dungeonId: req.dungeonId,
    layer: req.layer as DungeonLayer,
    enteredAt: now,
    status: "in_progress",
    deaths: 0,
    comboPeak: 0
  };

  return db.runTransaction(async (transaction) => {
    const counterRef = transaction.collection("dungeon_daily_limits")
      .doc(dailyCounterDocId(player.roleId, req.dungeonId, gameDay.key));
    const counter = await getOptionalDoc<{ used?: number }>(counterRef);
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

async function handleComplete(openid: string, req: DungeonCompleteRequest) {
  if (!isValidDungeonComplete(req)) {
    return { success: false, reason: "invalid_request" };
  }

  const playerDoc = await db.collection("players").where({ openid }).get();
  if (playerDoc.data.length === 0) {
    return { success: false, reason: "player_not_found" };
  }
  const player = playerDoc.data[0];

  const dungeonConfigDoc = await db.collection("dungeon_config")
    .where({ dungeonId: req.dungeonId })
    .get();

  if (dungeonConfigDoc.data.length === 0) {
    return { success: false, reason: "dungeon_not_found" };
  }

  const config = dungeonConfigDoc.data[0];
  const sessionDoc = await db.collection("dungeon_sessions")
    .where({ sessionId: req.sessionId, roleId: player.roleId, dungeonId: req.dungeonId })
    .limit(1)
    .get();

  if (sessionDoc.data.length === 0) {
    return { success: false, reason: "session_not_found" };
  }

  const existingSession = sessionDoc.data[0] as DungeonSession & { _id: string };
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
  const serverElapsedSec = Math.max(1, Math.floor((now - existingSession.enteredAt) / 1000));
  const maxTimeSec = config.durationSec ?? 480;
  if (serverElapsedSec > maxTimeSec + 60) {
    await db.collection("dungeon_sessions").doc(existingSession._id).update({ data: { status: "failed" } });
    return { success: false, reason: "session_expired" };
  }

  const scoreInput: DungeonScoreInput = {
    timeElapsedSec: serverElapsedSec,
    maxTimeSec,
    deaths: existingSession.deaths ?? 0,
    comboPeak: existingSession.comboPeak ?? 0,
    comboThreshold: 50,
    layer: existingSession.layer as DungeonLayer
  };

  const scoreResult = calculateDungeonScore(scoreInput);

  const gradeRewards: Record<DungeonGrade, DungeonCompleteResponse["rewards"]> = {
    S: [{ itemId: "item_refine_stone", amount: 10, bindRule: "bound" }, { itemId: "orange_equip_fragment", amount: 2, bindRule: "bound" }],
    A: [{ itemId: "item_refine_stone", amount: 6, bindRule: "bound" }, { itemId: "purple_equip_fragment", amount: 2, bindRule: "bound" }],
    B: [{ itemId: "item_refine_stone", amount: 3, bindRule: "bound" }, { itemId: "purple_equip_fragment", amount: 1, bindRule: "bound" }],
    C: [{ itemId: "item_refine_stone", amount: 1, bindRule: "bound" }]
  };

  const rewards = gradeRewards[scoreResult.grade];

  const result = await db.runTransaction(async (transaction) => {
    const sessionRef = transaction.collection("dungeon_sessions").doc(existingSession._id);
    const latestSessionDoc = await sessionRef.get();
    const latestSession = latestSessionDoc.data as DungeonSession;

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

    const completeResult: DungeonCompleteResult = {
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

export class FakeDungeonCloudFunction {
  constructor(private readonly assetStore = new InMemoryDungeonAssetStore()) {}

  private readonly runs = new Map<string, {
    runId: string;
    roleId: string;
    dungeonType: DungeonType;
    layer: DungeonLayer;
    durationSec: number;
    enteredAt: number;
    status: "in_progress" | "completed";
    comboPeak: number;
    deaths: number;
    result?: DungeonCompleteResponse;
  }>();

  enter(request: SharedDungeonEnterRequest): ApiResult<DungeonEnterResponse> {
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

  action(request: DungeonActionRequest): ApiResult<DungeonActionResult> {
    const run = this.runs.get(request.runId);
    if (!run || run.roleId !== request.meta.roleId) {
      return { ok: false, errorCode: "ERR_DUNGEON_RUN_MISSING", messageKey: "error.dungeon_run_missing" };
    }

    if (run.status !== "in_progress") {
      return { ok: false, errorCode: "ERR_DUNGEON_RUN_COMPLETED", messageKey: "error.dungeon_run_completed" };
    }

    run.comboPeak = Math.min(100, run.comboPeak + (request.action === "combo" ? 20 : 10));
    const elapsedSec = Math.max(1, Math.floor((request.meta.timestamp - run.enteredAt) / 1000));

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

  complete(request: SharedDungeonCompleteRequest): ApiResult<DungeonCompleteResponse> {
    const run = this.runs.get(request.runId);
    if (!run || run.roleId !== request.meta.roleId) {
      return { ok: false, errorCode: "ERR_DUNGEON_RUN_MISSING", messageKey: "error.dungeon_run_missing" };
    }

    if (run.status === "completed" && run.result) {
      return { ok: true, data: run.result };
    }

    const elapsedSec = Math.max(1, Math.floor((request.meta.timestamp - run.enteredAt) / 1000));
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
}

function isValidDungeonEnter(req: DungeonEnterRequest): boolean {
  return typeof req?.dungeonId === "string" && req.dungeonId.length > 0 && isDungeonLayer(req.layer);
}

function isValidDungeonComplete(req: DungeonCompleteRequest): boolean {
  return typeof req?.dungeonId === "string" && req.dungeonId.length > 0
    && typeof req.sessionId === "string" && req.sessionId.length > 0;
}

function isDungeonLayer(layer: string): layer is DungeonLayer {
  return ["I", "II", "III", "IV", "V", "VI", "VII"].includes(layer);
}

function resolveDungeonRewards(grade: DungeonGrade): DungeonCompleteResponse["rewards"] {
  const gradeRewards: Record<DungeonGrade, DungeonCompleteResponse["rewards"]> = {
    S: [{ itemId: "item_refine_stone", amount: 10, bindRule: "bound" }, { itemId: "orange_equip_fragment", amount: 2, bindRule: "bound" }],
    A: [{ itemId: "item_refine_stone", amount: 6, bindRule: "bound" }, { itemId: "purple_equip_fragment", amount: 2, bindRule: "bound" }],
    B: [{ itemId: "item_refine_stone", amount: 3, bindRule: "bound" }, { itemId: "purple_equip_fragment", amount: 1, bindRule: "bound" }],
    C: [{ itemId: "item_refine_stone", amount: 1, bindRule: "bound" }]
  };

  return gradeRewards[grade];
}

async function handleAbandon(openid: string, data: { sessionId: string }) {
  const playerDoc = await db.collection("players").where({ openid }).get();
  if (playerDoc.data.length === 0) {
    return { success: false, reason: "player_not_found" };
  }
  const player = playerDoc.data[0];

  const sessionDoc = await db.collection("dungeon_sessions")
    .where({ sessionId: data.sessionId, roleId: player.roleId })
    .get();

  if (sessionDoc.data.length === 0) {
    return { success: false, reason: "session_not_found" };
  }

  const session = sessionDoc.data[0] as DungeonSession & { _id: string };
  if (session.status !== "in_progress") {
    return { success: true, status: session.status };
  }

  const updateQuery = db.collection("dungeon_sessions")
    .where({ _id: session._id, status: "in_progress" }) as unknown as ConditionalUpdateQuery;
  const updateResult = await updateQuery.update({
    data: { status: "abandoned" }
  });

  if ((updateResult.stats?.updated ?? 0) !== 1) {
    return { success: false, reason: "session_not_in_progress" };
  }

  return { success: true };
}

async function handleDailyLimit(openid: string, req: DungeonEnterRequest) {
  const playerDoc = await db.collection("players").where({ openid }).get();
  if (playerDoc.data.length === 0) {
    return { success: false, reason: "player_not_found" };
  }
  const player = playerDoc.data[0];

  const dungeonConfigDoc = await db.collection("dungeon_config")
    .where({ dungeonId: req.dungeonId })
    .get();

  if (dungeonConfigDoc.data.length === 0) {
    return { success: false, reason: "dungeon_not_found" };
  }

  const config = dungeonConfigDoc.data[0];
  const gameDay = getGameDay(Date.now());
  const counterDoc = await getOptionalDoc<{ used?: number }>(
    db.collection("dungeon_daily_limits").doc(dailyCounterDocId(player.roleId, req.dungeonId, gameDay.key))
  );
  const used = Number(counterDoc?.used ?? 0);
  const dailyLimit = (config.dailyLimit ?? 0) + (player.isVip ? (config.vipExtraLimit ?? 0) : 0);

  return {
    success: true,
    used,
    limit: dailyLimit,
    remaining: Math.max(0, dailyLimit - used)
  };
}

function toDungeonCompleteResponse(sessionId: string, result: DungeonCompleteResult) {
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

function getGameDay(now: number): { key: string; startAt: number } {
  const dayIndex = Math.floor((now + GAME_DAY_TIMEZONE_OFFSET_MS) / DAY_MS);
  const startAt = dayIndex * DAY_MS - GAME_DAY_TIMEZONE_OFFSET_MS;
  return { key: new Date(startAt + GAME_DAY_TIMEZONE_OFFSET_MS).toISOString().slice(0, 10), startAt };
}

function dailyCounterDocId(roleId: string, dungeonId: string, gameDay: string): string {
  return [roleId, dungeonId, gameDay].map(encodeURIComponent).join("_");
}

function assetDocId(roleId: string): string {
  return encodeURIComponent(roleId);
}

async function getPersistentAssetState(
  assetRef: { get(): Promise<{ data: unknown }> },
  roleId: string
): Promise<PlayerAssetState> {
  const existing = await getOptionalDoc<PlayerAssetState>(assetRef);
  return existing ?? createPlayerAssetState(roleId);
}

export function isDocumentNotFoundError(error: unknown): boolean {
  const candidate = error as { code?: unknown; errCode?: unknown; message?: unknown };
  const code = String(candidate.code ?? candidate.errCode ?? "").toLowerCase();
  const message = String(candidate.message ?? "").toLowerCase();

  return code === "database_document_not_exist"
    || code === "document_not_found"
    || message.includes("document not exist")
    || message.includes("document not found");
}

async function getOptionalDoc<T>(docRef: { get(): Promise<{ data: unknown }> }): Promise<T | null> {
  try {
    const doc = await docRef.get();
    return doc.data as T;
  } catch (error) {
    if (isDocumentNotFoundError(error)) {
      return null;
    }
    throw error;
  }
}

class InMemoryDungeonAssetStore {
  private readonly states = new Map<string, PlayerAssetState>();

  grantRewards(input: {
    roleId: string;
    rewards: DungeonCompleteResponse["rewards"];
    operationId: string;
    createdAt: number;
  }) {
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
}
