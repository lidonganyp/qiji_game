import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  LeaderboardQueryRequest, LeaderboardQueryResponse,
  LeaderboardUpdateRequest, LeaderboardUpdateResponse,
  LeaderboardType
} from "../../../shared/types/leaderboard.types.js";
import {
  createLeaderboardState,
  updateLeaderboard,
  queryLeaderboard,
  type LeaderboardState
} from "../../../shared/domain/leaderboard.js";

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakeLeaderboardCloudFunction() as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakeLeaderboardCloudFunction {
  private leaderboards = new Map<LeaderboardType, LeaderboardState>();

  private getState(type: LeaderboardType): LeaderboardState {
    let state = this.leaderboards.get(type);
    if (!state) {
      state = createLeaderboardState(type);
      this.leaderboards.set(type, state);
    }
    return state;
  }

  query(request: LeaderboardQueryRequest): ApiResult<LeaderboardQueryResponse> {
    const state = this.getState(request.type);
    const page = Number.isInteger(request.page) && request.page && request.page > 0 ? request.page : 1;
    const pageSize = Number.isInteger(request.pageSize) && request.pageSize && request.pageSize > 0
      ? Math.min(request.pageSize, 100)
      : 20;
    const result = queryLeaderboard(state, request.meta.roleId, page, pageSize);
    return { ok: true, data: { ...result, type: request.type } };
  }

  update(request: LeaderboardUpdateRequest): ApiResult<LeaderboardUpdateResponse> {
    if (request.roleId !== request.meta.roleId) {
      return { ok: false, errorCode: "ERR_ROLE_MISMATCH", messageKey: "error.role_mismatch" };
    }
    if (!Number.isFinite(request.value) || !Number.isInteger(request.value) || request.value < 0) {
      return { ok: false, errorCode: "ERR_INVALID_LEADERBOARD_VALUE", messageKey: "error.invalid_leaderboard_value" };
    }

    const state = this.getState(request.type);
    const result = updateLeaderboard(state, request.roleId, request.roleName, request.value, request.guildName);
    this.leaderboards.set(request.type, result.state);
    return { ok: true, data: { newRank: result.newRank } };
  }
}
