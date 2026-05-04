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

export class FakeDailyCloudFunction {
  private taskStates: Map<string, DailyTaskState> = new Map();
  private offlineStates: Map<string, ReturnType<typeof createOfflineGainState>> = new Map();

  updateTask(request: DailyTaskUpdateRequest): ApiResult<DailyTaskUpdateResponse> {
    const roleId = request.meta.roleId;
    const state = this.ensureTaskState(roleId, request.meta.timestamp);
    const result = updateTaskProgress(state, request.taskId, request.increment);

    this.taskStates.set(roleId, result.state);

    return {
      ok: true,
      data: {
        task: result.state.tasks.find((t) => t.taskId === request.taskId) ?? result.state.tasks[0],
        completed: result.completed
      }
    };
  }

  claimTask(request: DailyTaskClaimRequest): ApiResult<DailyTaskClaimResponse> {
    const roleId = request.meta.roleId;
    const state = this.ensureTaskState(roleId, request.meta.timestamp);
    const result = claimTaskReward(state, request.taskId);

    if (!result.definition) {
      return { ok: false, errorCode: "ERR_TASK_NOT_COMPLETED", messageKey: "error.task_not_completed" };
    }

    this.taskStates.set(roleId, result.state);

    return {
      ok: true,
      data: {
        task: result.state.tasks.find((t) => t.taskId === request.taskId)!,
        rewards: {
          exp: result.definition.rewardExp,
          gold: result.definition.rewardGold,
          items: result.definition.rewardItems
        }
      }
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
