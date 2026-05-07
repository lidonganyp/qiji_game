import type { ApiResult } from "../../../shared/types/api.types.js";
import { type FakeVipCloudFunction } from "../../../server/cloudfunctions/vip/index.js";
import type {
  VipListRequest,
  VipListResponse,
  VipRechargeRequest,
  VipRechargeResponse,
  VipClaimDailyRequest,
  VipClaimDailyResponse,
} from "../../../shared/types/vip.types.js";

export class VipApiAdapter {
  constructor(private readonly fn: FakeVipCloudFunction) {}

  list(request: VipListRequest): ApiResult<VipListResponse> {
    return this.fn.list(request);
  }

  recharge(request: VipRechargeRequest): ApiResult<VipRechargeResponse> {
    return this.fn.recharge(request);
  }

  claimDaily(request: VipClaimDailyRequest): ApiResult<VipClaimDailyResponse> {
    return this.fn.claimDaily(request);
  }
}
