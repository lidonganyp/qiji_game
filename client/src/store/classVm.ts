import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  ClassInfoRequest,
  ClassInfoResponse,
  ClassDefinition,
  PlayerClass,
} from "../../../shared/types/class.types.js";

export interface ClassAdapter {
  info(request: ClassInfoRequest): ApiResult<ClassInfoResponse>;
}

export interface ClassVmState {
  playerClass: PlayerClass | null;
  availableClasses: ClassDefinition[];
  errorCode?: string;
}

export class ClassVm {
  private state: ClassVmState = { playerClass: null, availableClasses: [] };

  constructor(
    private readonly adapter: ClassAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): ClassVmState {
    return { ...this.state, availableClasses: [...this.state.availableClasses] };
  }

  load(): ClassVmState {
    const result = this.adapter.info({ meta: this.metaFactory() });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = {
      playerClass: result.data.playerClass,
      availableClasses: result.data.availableClasses,
    };
    return this.snapshot();
  }
}
