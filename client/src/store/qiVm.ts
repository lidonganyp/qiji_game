import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  QiInfoRequest,
  QiInfoResponse,
  QiConsumeRequest,
  QiConsumeResponse,
  QiRegenRequest,
  QiRegenResponse,
  QiState,
  QiSkillCost,
} from "../../../shared/types/qi.types.js";

export interface QiAdapter {
  info(request: QiInfoRequest): ApiResult<QiInfoResponse>;
  consume(request: QiConsumeRequest): ApiResult<QiConsumeResponse>;
  regen(request: QiRegenRequest): ApiResult<QiRegenResponse>;
}

export interface QiVmState {
  state: QiState | null;
  skillCosts: QiSkillCost[];
  lastConsume: QiConsumeResponse | null;
  errorCode?: string;
}

export class QiVm {
  private state: QiVmState = { state: null, skillCosts: [], lastConsume: null };

  constructor(
    private readonly adapter: QiAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): QiVmState {
    return { ...this.state, skillCosts: [...this.state.skillCosts] };
  }

  load(): QiVmState {
    const result = this.adapter.info({ meta: this.metaFactory() });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = {
      state: result.data.state,
      skillCosts: result.data.skillCosts,
      lastConsume: null,
    };
    return this.snapshot();
  }

  consume(skillId: string, skillLevel: number): QiVmState {
    const result = this.adapter.consume({ meta: this.metaFactory(), skillId, skillLevel });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = { ...this.state, lastConsume: result.data };
    return this.load();
  }

  regen(elapsedSec: number): QiVmState {
    const result = this.adapter.regen({ meta: this.metaFactory(), elapsedSec });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    return this.load();
  }
}
