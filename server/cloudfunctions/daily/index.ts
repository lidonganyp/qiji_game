import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  DailyTaskUpdateRequest,
  DailyTaskUpdateResponse,
  DailyTaskClaimRequest,
  DailyTaskClaimResponse,
  DailyTaskState,
  OfflineGainCalcRequest,
  OfflineGainCalcResponse
} from "../../../shared/types/daily.types.js";
import {
  createDailyTaskState,
  createOfflineGainState,
  updateTaskProgress,
  claimTaskReward,
  resetDailyTasks,
  calcOfflineGains
} from "../../../shared/domain/daily.js";
import { InMemoryAssetStore } from "../../runtime/inMemoryAssetStore.js";
import { applyRewardAssets, toBoundRewards } from "../../runtime/rewardAssets.js";

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakeDailyCloudFunction() as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakeDailyCloudFunction {
  private taskStates: Map<string, DailyTaskState> = new Map();
  private offlineStates: Map<string, ReturnType<typeof createOfflineGainState>> = new Map();
  private taskUpdateRequests = new Map<string, { taskId: string; increment: number; response: DailyTaskUpdateResponse }>();
  private taskClaimRequests = new Map<string, { taskId: string; response: DailyTaskClaimResponse }>();

  constructor(private readonly assetStore = new InMemoryAssetStore()) {}

  updateTask(request: DailyTaskUpdateRequest): ApiResult<DailyTaskUpdateResponse> {
    const roleId = request.meta.roleId;
    const requestKey = `${roleId}:${request.meta.requestId}:daily-update`;
    const existing = this.taskUpdateRequests.get(requestKey);
    if (existing) {
      if (existing.taskId !== request.taskId || existing.increment !== request.increment) {
        return { ok: false, errorCode: "ERR_DAILY_IDEMPOTENCY_CONFLICT", messageKey: "error.daily_idempotency_conflict" };
      }

      return { ok: true, data: cloneTaskUpdateResponse(existing.response) };
    }

    if (!Number.isInteger(request.increment) || request.increment <= 0) {
      return { ok: false, errorCode: "ERR_INVALID_TASK_INCREMENT", messageKey: "error.invalid_task_increment" };
    }

    const state = this.ensureTaskState(roleId, request.meta.timestamp);
    const result = updateTaskProgress(state, request.taskId, request.increment);

    this.taskStates.set(roleId, result.state);
    const task = result.state.tasks.find((t) => t.taskId === request.taskId) ?? result.state.tasks[0];
    const response = {
      task,
      completed: result.completed
    };
    this.taskUpdateRequests.set(requestKey, { taskId: request.taskId, increment: request.increment, response });

    return {
      ok: true,
      data: cloneTaskUpdateResponse(response)
    };
  }

  claimTask(request: DailyTaskClaimRequest): ApiResult<DailyTaskClaimResponse> {
    const roleId = request.meta.roleId;
    const requestKey = `${roleId}:${request.meta.requestId}:daily-claim`;
    const existing = this.taskClaimRequests.get(requestKey);
    if (existing) {
      if (existing.taskId !== request.taskId) {
        return { ok: false, errorCode: "ERR_DAILY_IDEMPOTENCY_CONFLICT", messageKey: "error.daily_idempotency_conflict" };
      }
      return { ok: true, data: cloneTaskClaimResponse(existing.response) };
    }

    const state = this.ensureTaskState(roleId, request.meta.timestamp);
    const result = claimTaskReward(state, request.taskId);

    if (!result.definition) {
      return { ok: false, errorCode: "ERR_TASK_NOT_COMPLETED", messageKey: "error.task_not_completed" };
    }

    const assets = applyRewardAssets({
      assetStore: this.assetStore,
      roleId,
      rewards: toBoundRewards(result.definition.rewardItems),
      source: "daily",
      operationId: `daily:${request.taskId}:${state.lastResetAt}:claim`,
      createdAt: request.meta.timestamp
    });
    if (!assets.ok || !assets.data) {
      return { ok: false, errorCode: assets.errorCode, messageKey: assets.messageKey };
    }

    this.taskStates.set(roleId, result.state);
    const response = {
      task: result.state.tasks.find((t) => t.taskId === request.taskId)!,
      rewards: {
        exp: result.definition.rewardExp,
        gold: result.definition.rewardGold,
        items: result.definition.rewardItems
      },
      ...assets.data
    };
    this.taskClaimRequests.set(requestKey, { taskId: request.taskId, response });

    return {
      ok: true,
      data: cloneTaskClaimResponse(response)
    };
  }

  calcOffline(request: OfflineGainCalcRequest): ApiResult<OfflineGainCalcResponse> {
    const roleId = request.meta.roleId;
    const offlineState = this.ensureOfflineState(roleId);
    const result = calcOfflineGains(offlineState, request.meta.timestamp, 1000, 500);

    this.offlineStates.set(roleId, { ...offlineState, lastOnlineAt: request.meta.timestamp });

    return {
      ok: true,
      data: {
        offlineSec: result.offlineSec,
        expGained: result.expGained,
        goldGained: result.goldGained,
        itemsGained: []
      }
    };
  }

  private ensureTaskState(roleId: string, nowMs: number): DailyTaskState {
    if (!this.taskStates.has(roleId)) {
      this.taskStates.set(roleId, createDailyTaskState());
    }
    const state = this.taskStates.get(roleId)!;
    return resetDailyTasks(state, nowMs);
  }

  private ensureOfflineState(roleId: string) {
    if (!this.offlineStates.has(roleId)) {
      this.offlineStates.set(roleId, createOfflineGainState());
    }
    return this.offlineStates.get(roleId)!;
  }
}

function cloneTaskUpdateResponse(response: DailyTaskUpdateResponse): DailyTaskUpdateResponse {
  return {
    task: { ...response.task },
    completed: response.completed
  };
}

function cloneTaskClaimResponse(response: DailyTaskClaimResponse): DailyTaskClaimResponse {
  return {
    task: { ...response.task },
    rewards: {
      exp: response.rewards.exp,
      gold: response.rewards.gold,
      items: response.rewards.items.map((item) => ({ ...item }))
    },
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
