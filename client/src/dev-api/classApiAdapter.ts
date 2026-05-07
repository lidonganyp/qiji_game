import type { ApiResult } from "../../../shared/types/api.types.js";
import type { ClassInfoRequest, ClassInfoResponse } from "../../../shared/types/class.types.js";
import { type FakeClassCloudFunction } from "../../../server/cloudfunctions/class/index.js";

export class ClassApiAdapter {
  constructor(private readonly fn: FakeClassCloudFunction) {}
  info(req: ClassInfoRequest): ApiResult<ClassInfoResponse> {
    return this.fn.info(req);
  }
}
