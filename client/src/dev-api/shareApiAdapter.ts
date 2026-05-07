import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  ShareGenerateRequest,
  ShareGenerateResponse,
} from "../../../shared/types/share.types.js";
import { type FakeShareCloudFunction } from "../../../server/cloudfunctions/share/index.js";

export class ShareApiAdapter {
  constructor(private readonly fn: FakeShareCloudFunction) {}
  generate(req: ShareGenerateRequest): ApiResult<ShareGenerateResponse> {
    return this.fn.generate(req);
  }
}
