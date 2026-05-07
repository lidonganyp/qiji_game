import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  WingListRequest,
  WingListResponse,
  WingUpgradeRequest,
  WingUpgradeResponse,
  WingEquipRequest,
  WingEquipResponse,
  WingState,
} from "../../../shared/types/wing.types.js";

export interface WingAdapter {
  list(request: WingListRequest): ApiResult<WingListResponse>;
  upgrade(request: WingUpgradeRequest): ApiResult<WingUpgradeResponse>;
  equip(request: WingEquipRequest): ApiResult<WingEquipResponse>;
}

export interface WingVmState {
  state: WingState | null;
  availableWings: { wingId: string; name: string; stage: number; quality: string }[];
  lastUpgradeResult: { success: boolean; newStage: number } | null;
  errorCode?: string;
}

export class WingVm {
  private vmState: WingVmState = { state: null, availableWings: [], lastUpgradeResult: null };

  constructor(
    private readonly adapter: WingAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): WingVmState {
    return { ...this.vmState };
  }

  load(): WingVmState {
    const result = this.adapter.list({ meta: this.metaFactory() });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.vmState = {
      state: result.data.state,
      availableWings: result.data.availableWings.map((w) => ({
        wingId: w.wingId,
        name: w.name,
        stage: w.stage,
        quality: w.quality,
      })),
      lastUpgradeResult: null,
    };
    return this.snapshot();
  }

  upgrade(targetWingId: string): WingVmState {
    const result = this.adapter.upgrade({ meta: this.metaFactory(), targetWingId });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.vmState = {
      ...this.vmState,
      state: result.data.state,
      lastUpgradeResult: {
        success: result.data.result.success,
        newStage: result.data.result.newStage,
      },
    };
    return this.snapshot();
  }

  equip(wingId: string): WingVmState {
    const result = this.adapter.equip({ meta: this.metaFactory(), wingId });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.vmState = { ...this.vmState, state: result.data.state };
    return this.snapshot();
  }
}
