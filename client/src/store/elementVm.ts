import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  ElementInfoRequest,
  ElementInfoResponse,
  ElementSwitchRequest,
  ElementSwitchResponse,
  ElementState,
  ElementDefinition,
  ElementType,
} from "../../../shared/types/element.types.js";

export interface ElementAdapter {
  info(request: ElementInfoRequest): ApiResult<ElementInfoResponse>;
  switchElement(request: ElementSwitchRequest): ApiResult<ElementSwitchResponse>;
}

export interface ElementVmState {
  state: ElementState | null;
  definitions: ElementDefinition[];
  lastSwitch: ElementSwitchResponse | null;
  errorCode?: string;
}

export class ElementVm {
  private state: ElementVmState = { state: null, definitions: [], lastSwitch: null };

  constructor(
    private readonly adapter: ElementAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): ElementVmState {
    return { ...this.state, definitions: [...this.state.definitions] };
  }

  load(): ElementVmState {
    const result = this.adapter.info({ meta: this.metaFactory() });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = {
      state: result.data.state,
      definitions: result.data.definitions,
      lastSwitch: null,
    };
    return this.snapshot();
  }

  switchTo(targetElement: ElementType): ElementVmState {
    const result = this.adapter.switchElement({ meta: this.metaFactory(), targetElement });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = { ...this.state, lastSwitch: result.data };
    return this.load();
  }
}
