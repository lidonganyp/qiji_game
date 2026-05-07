import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  QiInfoRequest,
  QiInfoResponse,
  QiConsumeRequest,
  QiConsumeResponse,
  QiRegenRequest,
  QiRegenResponse,
} from "../../../shared/types/qi.types.js";
import { type FakeQiCloudFunction } from "../../../server/cloudfunctions/qi/index.js";

export class QiApiAdapter {
  constructor(private readonly fn: FakeQiCloudFunction) {}
  info(req: QiInfoRequest): ApiResult<QiInfoResponse> {
    return this.fn.info(req);
  }
  consume(req: QiConsumeRequest): ApiResult<QiConsumeResponse> {
    return this.fn.consume(req);
  }
  regen(req: QiRegenRequest): ApiResult<QiRegenResponse> {
    return this.fn.regen(req);
  }
}
