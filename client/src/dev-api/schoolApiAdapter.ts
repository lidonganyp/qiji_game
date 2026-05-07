import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  SchoolInfoRequest,
  SchoolInfoResponse,
  SchoolActivateRequest,
  SchoolActivateResponse,
} from "../../../shared/types/school.types.js";
import { type FakeSchoolCloudFunction } from "../../../server/cloudfunctions/school/index.js";

export class SchoolApiAdapter {
  constructor(private readonly fn: FakeSchoolCloudFunction) {}
  info(req: SchoolInfoRequest): ApiResult<SchoolInfoResponse> {
    return this.fn.info(req);
  }
  activate(req: SchoolActivateRequest): ApiResult<SchoolActivateResponse> {
    return this.fn.activate(req);
  }
}
