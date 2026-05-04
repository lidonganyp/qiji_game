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
    const page = request.page ?? 1;
    const pageSize = request.pageSize ?? 20;
    const result = queryLeaderboard(state, request.meta.roleId, page, pageSize);
    return { ok: true, data: { ...result, type: request.type } };
  }

  update(request: LeaderboardUpdateRequest): ApiResult<LeaderboardUpdateResponse> {
    const state = this.getState(request.type);
    const result = updateLeaderboard(state, request.roleId, request.roleName, request.value, request.guildName);
    this.leaderboards.set(request.type, result.state);
    return { ok: true, data: { newRank: result.newRank } };
  }
}
