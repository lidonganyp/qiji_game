import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  SkillListRequest,
  SkillListResponse,
  SkillUpgradeRequest,
  SkillUpgradeResponse,
  SkillCastRequest,
  SkillCastResponse,
} from "../../../shared/types/skill.types.js";
import { type FakeSkillCloudFunction } from "../../../server/cloudfunctions/skill/index.js";

export class SkillApiAdapter {
  constructor(private readonly fn: FakeSkillCloudFunction) {}

  list(req: SkillListRequest): ApiResult<SkillListResponse> {
    return this.fn.list(req);
  }
  upgrade(req: SkillUpgradeRequest): ApiResult<SkillUpgradeResponse> {
    return this.fn.upgrade(req);
  }
  cast(req: SkillCastRequest): ApiResult<SkillCastResponse> {
    return this.fn.cast(req);
  }
}
