import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  VipListRequest,
  VipListResponse,
  VipRechargeRequest,
  VipRechargeResponse,
  VipClaimDailyRequest,
  VipClaimDailyResponse,
  VipState,
} from "../../../shared/types/vip.types.js";

export interface VipAdapter {
  list(request: VipListRequest): ApiResult<VipListResponse>;
  recharge(request: VipRechargeRequest): ApiResult<VipRechargeResponse>;
  claimDaily(request: VipClaimDailyRequest): ApiResult<VipClaimDailyResponse>;
}

export interface VipVmState {
  state: VipState | null;
  levels: { vipLevel: number; totalRecharge: number }[];
  errorCode?: string;
}

export class VipVm {
  private vmState: VipVmState = { state: null, levels: [] };

  constructor(
    private readonly adapter: VipAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): VipVmState {
    return { ...this.vmState };
  }

  load(): VipVmState {
    const result = this.adapter.list({ meta: this.metaFactory() });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.vmState = {
      state: result.data.state,
      levels: result.data.levels.map((l) => ({
        vipLevel: l.vipLevel,
        totalRecharge: l.totalRecharge,
      })),
    };
    return this.snapshot();
  }

  recharge(amount: number): VipVmState {
    const result = this.adapter.recharge({ meta: this.metaFactory(), amount });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.vmState = { ...this.vmState, state: result.data.state };
    return this.snapshot();
  }

  claimDaily(): VipVmState {
    const result = this.adapter.claimDaily({ meta: this.metaFactory() });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.vmState = { ...this.vmState, state: result.data.state };
    return this.snapshot();
  }
}
