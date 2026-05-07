import type { ApiResult } from "../../../shared/types/api.types.js";
import { type FakeLeaderboardCloudFunction } from "../../../server/cloudfunctions/leaderboard/index.js";
import type {
  LeaderboardQueryRequest,
  LeaderboardQueryResponse,
} from "../../../shared/types/leaderboard.types.js";

export class LeaderboardApiAdapter {
  constructor(private readonly fn: FakeLeaderboardCloudFunction) {}

  query(request: LeaderboardQueryRequest): ApiResult<LeaderboardQueryResponse> {
    return this.fn.query(request);
  }
}
