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
  private rechargeRequests = new Map<string, { amount: number; response: VipRechargeResponse }>();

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
    const requestKey = `${request.meta.roleId}:${request.meta.requestId}:vip-recharge`;
    const existing = this.rechargeRequests.get(requestKey);
    if (existing) {
      if (existing.amount !== request.amount) {
        return { ok: false, errorCode: "ERR_VIP_IDEMPOTENCY_CONFLICT", messageKey: "error.vip_idempotency_conflict" };
      }

      return { ok: true, data: cloneVipRechargeResponse(existing.response) };
    }

    if (!Number.isInteger(request.amount) || request.amount <= 0) {
      return { ok: false, errorCode: "ERR_INVALID_RECHARGE_AMOUNT", messageKey: "error.invalid_recharge_amount" };
    }

    const state = this.getState(request.meta.roleId);
    const result = addRecharge(state, request.amount);
    this.vipStates.set(request.meta.roleId, result.state);
    const response = { state: result.state, vipLevelChanged: result.vipLevelChanged, newVipLevel: result.newVipLevel };
    this.rechargeRequests.set(requestKey, { amount: request.amount, response });
    return { ok: true, data: cloneVipRechargeResponse(response) };
  }

  claimDaily(request: VipClaimDailyRequest): ApiResult<VipClaimDailyResponse> {
    const state = this.getState(request.meta.roleId);
    const result = claimDailyRefineStones(state);
    this.vipStates.set(request.meta.roleId, result.state);
    return { ok: true, data: { state: result.state, rewards: result.rewards } };
  }
}

function cloneVipRechargeResponse(response: VipRechargeResponse): VipRechargeResponse {
  return {
    state: { ...response.state },
    vipLevelChanged: response.vipLevelChanged,
    newVipLevel: response.newVipLevel
  };
}
