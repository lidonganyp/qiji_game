import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  RebirthInfoRequest,
  RebirthInfoResponse,
  RebirthAttemptRequest,
  RebirthAttemptResponse,
  RebirthState,
  RebirthDefinition,
} from "../../../shared/types/rebirth.types.js";

export interface RebirthAdapter {
  info(request: RebirthInfoRequest): ApiResult<RebirthInfoResponse>;
  attempt(request: RebirthAttemptRequest): ApiResult<RebirthAttemptResponse>;
}

export interface RebirthVmState {
  current: RebirthState | null;
  nextRebirth: RebirthDefinition | null;
  canRebirth: boolean;
  missingRequirements: string[];
  lastAttempt: RebirthAttemptResponse | null;
  errorCode?: string;
}

export class RebirthVm {
  private state: RebirthVmState = {
    current: null,
    nextRebirth: null,
    canRebirth: false,
    missingRequirements: [],
    lastAttempt: null,
  };

  constructor(
    private readonly adapter: RebirthAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): RebirthVmState {
    return { ...this.state, missingRequirements: [...this.state.missingRequirements] };
  }

  load(): RebirthVmState {
    const result = this.adapter.info({ meta: this.metaFactory() });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = {
      current: result.data.current,
      nextRebirth: result.data.nextRebirth,
      canRebirth: result.data.canRebirth,
      missingRequirements: result.data.missingRequirements,
      lastAttempt: null,
    };
    return this.snapshot();
  }

  attempt(useProtectionCharm: boolean): RebirthVmState {
    const result = this.adapter.attempt({ meta: this.metaFactory(), useProtectionCharm });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = { ...this.state, lastAttempt: result.data };
    return this.load();
  }
}
