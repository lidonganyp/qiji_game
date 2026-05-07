import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  RefineAttemptRequest,
  RefineAttemptResponse,
} from "../../../shared/types/refine.types.js";

export interface RefineAdapter {
  attempt(request: RefineAttemptRequest): ApiResult<RefineAttemptResponse>;
}

export interface RefineVmState {
  lastResult: RefineAttemptResponse | null;
  history: RefineAttemptResponse[];
  errorCode?: string;
}

export class RefineVm {
  private state: RefineVmState = { lastResult: null, history: [] };

  constructor(
    private readonly adapter: RefineAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): RefineVmState {
    return { ...this.state, history: [...this.state.history] };
  }

  attempt(equipId: string, targetLevel: number): RefineVmState {
    const result = this.adapter.attempt({ meta: this.metaFactory(), equipId, targetLevel });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = {
      lastResult: result.data,
      history: [...this.state.history, result.data],
    };
    return this.snapshot();
  }
}
