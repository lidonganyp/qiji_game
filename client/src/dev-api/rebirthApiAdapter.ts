import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  RebirthInfoRequest, RebirthInfoResponse,
  RebirthAttemptRequest, RebirthAttemptResponse
} from "../../../shared/types/rebirth.types.js";
import { FakeRebirthCloudFunction } from "../../../server/cloudfunctions/rebirth/index.js";

export class RebirthApiAdapter {
  constructor(private readonly fn: FakeRebirthCloudFunction) {}
  info(req: RebirthInfoRequest): ApiResult<RebirthInfoResponse> { return this.fn.info(req); }
  attempt(req: RebirthAttemptRequest): ApiResult<RebirthAttemptResponse> { return this.fn.attempt(req); }
}
