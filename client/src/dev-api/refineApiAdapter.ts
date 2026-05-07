import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  RefineAttemptRequest,
  RefineAttemptResponse,
} from "../../../shared/types/refine.types.js";
import { type FakeRefineCloudFunction } from "../../../server/cloudfunctions/refine/index.js";

export class RefineApiAdapter {
  constructor(private readonly fn: FakeRefineCloudFunction) {}
  attempt(req: RefineAttemptRequest): ApiResult<RefineAttemptResponse> {
    return this.fn.attempt(req);
  }
}
