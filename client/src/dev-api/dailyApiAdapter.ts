import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  DailyTaskUpdateRequest,
  DailyTaskUpdateResponse,
  DailyTaskClaimRequest,
  DailyTaskClaimResponse,
  OfflineGainCalcRequest,
  OfflineGainCalcResponse,
} from "../../../shared/types/daily.types.js";
import { type FakeDailyCloudFunction } from "../../../server/cloudfunctions/daily/index.js";

export class DailyApiAdapter {
  constructor(private readonly fn: FakeDailyCloudFunction) {}
  update(request: DailyTaskUpdateRequest): ApiResult<DailyTaskUpdateResponse> {
    return this.fn.updateTask(request);
  }
  claim(request: DailyTaskClaimRequest): ApiResult<DailyTaskClaimResponse> {
    return this.fn.claimTask(request);
  }
  offlineGains(request: OfflineGainCalcRequest): ApiResult<OfflineGainCalcResponse> {
    return this.fn.calcOffline(request);
  }
}
