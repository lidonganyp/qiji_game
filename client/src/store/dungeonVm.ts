import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  DungeonEnterRequest,
  DungeonEnterResponse,
  DungeonCompleteRequest,
  DungeonCompleteResponse,
  DungeonActionRequest,
  DungeonActionResult,
} from "../../../shared/types/dungeon.types.js";

export interface DungeonAdapter {
  enter(request: DungeonEnterRequest): ApiResult<DungeonEnterResponse>;
  act(request: DungeonActionRequest): ApiResult<DungeonActionResult>;
  complete(request: DungeonCompleteRequest): ApiResult<DungeonCompleteResponse>;
}

export type DungeonVmStatus = "idle" | "entered" | "in_progress" | "completed" | "error";

export interface DungeonVmState {
  status: DungeonVmStatus;
  runId: string | null;
  lastActionResult: DungeonActionResult | null;
  lastComplete: DungeonCompleteResponse | null;
  errorCode?: string;
}

export class DungeonVm {
  private state: DungeonVmState = {
    status: "idle",
    runId: null,
    lastActionResult: null,
    lastComplete: null,
  };

  constructor(
    private readonly adapter: DungeonAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): DungeonVmState {
    return { ...this.state };
  }

  enter(dungeonType: string, layer: string): DungeonVmState {
    const result = this.adapter.enter({
      meta: this.metaFactory(),
      dungeonType: dungeonType as DungeonEnterRequest["dungeonType"],
      layer: layer as DungeonEnterRequest["layer"],
    });
    if (!result.ok || !result.data) {
      this.state = {
        status: "error",
        runId: null,
        lastActionResult: null,
        lastComplete: null,
        errorCode: result.errorCode,
      };
      return this.snapshot();
    }
    this.state = {
      status: "entered",
      runId: result.data.runId,
      lastActionResult: null,
      lastComplete: null,
    };
    return this.snapshot();
  }

  act(action: string, strategy?: string): DungeonVmState {
    if (!this.state.runId) {
      this.state = { ...this.state, errorCode: "not_entered" };
      return this.snapshot();
    }
    const result = this.adapter.act({
      meta: this.metaFactory(),
      runId: this.state.runId,
      action,
      strategy,
    });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = { ...this.state, status: "in_progress", lastActionResult: result.data };
    return this.snapshot();
  }

  complete(): DungeonVmState {
    if (!this.state.runId) {
      this.state = { ...this.state, errorCode: "not_entered" };
      return this.snapshot();
    }
    const result = this.adapter.complete({ meta: this.metaFactory(), runId: this.state.runId });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = {
      status: "completed",
      runId: null,
      lastActionResult: null,
      lastComplete: result.data,
    };
    return this.snapshot();
  }
}
