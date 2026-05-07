import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  AchievementUpdateRequest,
  AchievementUpdateResponse,
  CheckInRequest,
  CheckInResponse,
  BattlePassExpRequest,
  BattlePassExpResponse,
  BattlePassClaimRequest,
  BattlePassClaimResponse,
} from "../../../shared/types/achieve.types.js";
import { type FakeAchieveCloudFunction } from "../../../server/cloudfunctions/achieve/index.js";

export class AchieveApiAdapter {
  constructor(private readonly fn: FakeAchieveCloudFunction) {}
  updateAchievement(req: AchievementUpdateRequest): ApiResult<AchievementUpdateResponse> {
    return this.fn.updateAchievement(req);
  }
  checkIn(req: CheckInRequest): ApiResult<CheckInResponse> {
    return this.fn.doCheckIn(req);
  }
  addBattlePassExp(req: BattlePassExpRequest): ApiResult<BattlePassExpResponse> {
    return this.fn.addBattlePassExp(req);
  }
  claimBattlePass(req: BattlePassClaimRequest): ApiResult<BattlePassClaimResponse> {
    return this.fn.claimBattlePass(req);
  }
}
