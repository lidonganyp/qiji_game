import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  DailyTaskUpdateRequest,
  DailyTaskUpdateResponse,
  DailyTaskClaimRequest,
  DailyTaskClaimResponse,
  OfflineGainCalcRequest,
  OfflineGainCalcResponse,
  DailyTaskProgress,
} from "../../../shared/types/daily.types.js";

export interface DailyAdapter {
  update(request: DailyTaskUpdateRequest): ApiResult<DailyTaskUpdateResponse>;
  claim(request: DailyTaskClaimRequest): ApiResult<DailyTaskClaimResponse>;
  offlineGains(request: OfflineGainCalcRequest): ApiResult<OfflineGainCalcResponse>;
}

export interface DailyVmState {
  tasks: DailyTaskProgress[];
  activityPoints: number;
  lastClaim: DailyTaskClaimResponse | null;
  offlineGains: OfflineGainCalcResponse | null;
  errorCode?: string;
}

export class DailyVm {
  private state: DailyVmState = {
    tasks: [],
    activityPoints: 0,
    lastClaim: null,
    offlineGains: null,
  };

  constructor(
    private readonly adapter: DailyAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): DailyVmState {
    return { ...this.state, tasks: [...this.state.tasks] };
  }

  updateTask(taskId: string, increment: number): DailyVmState {
    const result = this.adapter.update({ meta: this.metaFactory(), taskId, increment });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    const idx = this.state.tasks.findIndex((t) => t.taskId === taskId);
    if (idx !== -1) {
      const newTasks = [...this.state.tasks];
      newTasks[idx] = result.data.task;
      this.state = { ...this.state, tasks: newTasks };
    }
    return this.snapshot();
  }

  claim(taskId: string): DailyVmState {
    const result = this.adapter.claim({ meta: this.metaFactory(), taskId });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = { ...this.state, lastClaim: result.data };
    return this.snapshot();
  }

  collectOfflineGains(): DailyVmState {
    const result = this.adapter.offlineGains({ meta: this.metaFactory() });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = { ...this.state, offlineGains: result.data };
    return this.snapshot();
  }
}
