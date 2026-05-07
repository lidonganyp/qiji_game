import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  LeaderboardQueryRequest,
  LeaderboardQueryResponse,
  LeaderboardEntry,
  LeaderboardType,
} from "../../../shared/types/leaderboard.types.js";

export interface LeaderboardAdapter {
  query(request: LeaderboardQueryRequest): ApiResult<LeaderboardQueryResponse>;
}

export interface LeaderboardVmState {
  type: LeaderboardType | null;
  entries: LeaderboardEntry[];
  myRank: number;
  myValue: number;
  total: number;
  page: number;
  errorCode?: string;
}

export class LeaderboardVm {
  private vmState: LeaderboardVmState = {
    type: null,
    entries: [],
    myRank: 0,
    myValue: 0,
    total: 0,
    page: 1,
  };

  constructor(
    private readonly adapter: LeaderboardAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): LeaderboardVmState {
    return { ...this.vmState, entries: [...this.vmState.entries] };
  }

  load(type: LeaderboardType, page?: number): LeaderboardVmState {
    const result = this.adapter.query({ meta: this.metaFactory(), type, page, pageSize: 20 });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.vmState = {
      type: result.data.type,
      entries: result.data.entries,
      myRank: result.data.myRank,
      myValue: result.data.myValue,
      total: result.data.total,
      page: result.data.page,
    };
    return this.snapshot();
  }
}
