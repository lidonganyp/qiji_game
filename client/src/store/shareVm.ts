import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  ShareGenerateRequest,
  ShareGenerateResponse,
} from "../../../shared/types/share.types.js";

export interface ShareAdapter {
  generate(request: ShareGenerateRequest): ApiResult<ShareGenerateResponse>;
}

export interface ShareVmState {
  lastShare: ShareGenerateResponse | null;
  history: ShareGenerateResponse[];
  errorCode?: string;
}

export class ShareVm {
  private state: ShareVmState = { lastShare: null, history: [] };

  constructor(
    private readonly adapter: ShareAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): ShareVmState {
    return { ...this.state, history: [...this.state.history] };
  }

  generate(
    templateId: string,
    targetId: string,
    params: Record<string, string | number>,
  ): ShareVmState {
    const result = this.adapter.generate({
      meta: this.metaFactory(),
      templateId,
      targetId,
      params,
    });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = {
      lastShare: result.data,
      history: [...this.state.history, result.data],
    };
    return this.snapshot();
  }
}
