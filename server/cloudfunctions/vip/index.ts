import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  VipListRequest, VipListResponse,
  VipRechargeRequest, VipRechargeResponse,
  VipClaimDailyRequest, VipClaimDailyResponse
} from "../../../shared/types/vip.types.js";
import {
  createVipState,
  addRecharge,
  claimDailyRefineStones,
  VIP_LEVELS,
  type VipState
} from "../../../shared/domain/vip.js";

export class FakeVipCloudFunction {
  private vipStates = new Map<string, VipState>();

  private getState(roleId: string): VipState {
    let state = this.vipStates.get(roleId);
    if (!state) {
      state = createVipState();
      this.vipStates.set(roleId, state);
    }
    return state;
  }

  list(request: VipListRequest): ApiResult<VipListResponse> {
    const state = this.getState(request.meta.roleId);
    return { ok: true, data: { state, levels: VIP_LEVELS } };
  }

  recharge(request: VipRechargeRequest): ApiResult<VipRechargeResponse> {
    const state = this.getState(request.meta.roleId);
    const result = addRecharge(state, request.amount);
    this.vipStates.set(request.meta.roleId, result.state);
    return { ok: true, data: { state: result.state, vipLevelChanged: result.vipLevelChanged, newVipLevel: result.newVipLevel } };
  }

  claimDaily(request: VipClaimDailyRequest): ApiResult<VipClaimDailyResponse> {
    const state = this.getState(request.meta.roleId);
    const result = claimDailyRefineStones(state);
    this.vipStates.set(request.meta.roleId, result.state);
    return { ok: true, data: { state: result.state, rewards: result.rewards } };
  }
}
