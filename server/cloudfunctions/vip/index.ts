import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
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
  resetDailyClaims,
  VIP_LEVELS,
  type VipState
} from "../../../shared/domain/vip.js";
import { InMemoryAssetStore } from "../../runtime/inMemoryAssetStore.js";
import { applyRewardAssets, toBoundRewards } from "../../runtime/rewardAssets.js";

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakeVipCloudFunction() as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakeVipCloudFunction {
  private vipStates = new Map<string, VipState>();
  private dailyClaimDays = new Map<string, string>();
  private rechargeRequests = new Map<string, { amount: number; response: VipRechargeResponse }>();
  private claimDailyRequests = new Map<string, VipClaimDailyResponse>();

  constructor(private readonly assetStore = new InMemoryAssetStore()) {}

  private getState(roleId: string): VipState {
    let state = this.vipStates.get(roleId);
    if (!state) {
      state = createVipState();
      this.vipStates.set(roleId, state);
    }
    return state;
  }

  private getStateForDay(roleId: string, dayKey: string): VipState {
    const current = this.getState(roleId);
    const previousDay = this.dailyClaimDays.get(roleId);
    if (previousDay === dayKey) {
      return current;
    }

    const reset = resetDailyClaims(current);
    this.vipStates.set(roleId, reset);
    this.dailyClaimDays.set(roleId, dayKey);
    return reset;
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
    const requestKey = `${request.meta.roleId}:${request.meta.requestId}:vip-daily`;
    const existing = this.claimDailyRequests.get(requestKey);
    if (existing) {
      return { ok: true, data: cloneVipClaimDailyResponse(existing) };
    }

    const dayKey = currentDayKey(request.meta.timestamp);
    const state = this.getStateForDay(request.meta.roleId, dayKey);
    const result = claimDailyRefineStones(state);
    if (result.rewards.length === 0) {
      return { ok: false, errorCode: "ERR_VIP_DAILY_UNAVAILABLE", messageKey: "error.vip_daily_unavailable" };
    }

    const assets = applyRewardAssets({
      assetStore: this.assetStore,
      roleId: request.meta.roleId,
      rewards: toBoundRewards(result.rewards),
      source: "vip",
      operationId: `vip:${request.meta.roleId}:daily:${currentDayKey(request.meta.timestamp)}`,
      createdAt: request.meta.timestamp
    });
    if (!assets.ok || !assets.data) {
      return { ok: false, errorCode: assets.errorCode, messageKey: assets.messageKey };
    }

    this.vipStates.set(request.meta.roleId, result.state);
    const response = { state: result.state, rewards: result.rewards, ...assets.data };
    this.claimDailyRequests.set(requestKey, response);
    return { ok: true, data: cloneVipClaimDailyResponse(response) };
  }
}

function cloneVipRechargeResponse(response: VipRechargeResponse): VipRechargeResponse {
  return {
    state: { ...response.state },
    vipLevelChanged: response.vipLevelChanged,
    newVipLevel: response.newVipLevel
  };
}

function cloneVipClaimDailyResponse(response: VipClaimDailyResponse): VipClaimDailyResponse {
  return {
    state: { ...response.state },
    rewards: response.rewards.map((reward) => ({ ...reward })),
    assetApplied: response.assetApplied,
    ledgerEntries: response.ledgerEntries.map((entry) => ({ ...entry })),
    assetSnapshot: {
      roleId: response.assetSnapshot.roleId,
      balances: { ...response.assetSnapshot.balances },
      inventory: response.assetSnapshot.inventory.map((stack) => ({ ...stack })),
      equipment: response.assetSnapshot.equipment.map((equipment) => ({
        ...equipment,
        affixes: equipment.affixes.map((affix) => ({ ...affix })),
        buildTags: [...equipment.buildTags]
      })),
      ledger: response.assetSnapshot.ledger.map((entry) => ({ ...entry })),
      appliedOperations: [...response.assetSnapshot.appliedOperations]
    }
  };
}

function currentDayKey(timestamp: number): string {
  return new Date(timestamp).toISOString().slice(0, 10);
}
