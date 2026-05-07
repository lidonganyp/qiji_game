import type { ApiResult } from "../../../shared/types/api.types.js";
import { type FakeMountCloudFunction } from "../../../server/cloudfunctions/mount/index.js";
import type {
  MountListRequest,
  MountListResponse,
  MountActivateRequest,
  MountActivateResponse,
  MountUpgradeRequest,
  MountUpgradeResponse,
} from "../../../shared/types/mount.types.js";

export class MountApiAdapter {
  constructor(private readonly fn: FakeMountCloudFunction) {}

  list(request: MountListRequest): ApiResult<MountListResponse> {
    return this.fn.list(request);
  }

  activate(request: MountActivateRequest): ApiResult<MountActivateResponse> {
    return this.fn.activate(request);
  }

  upgrade(request: MountUpgradeRequest): ApiResult<MountUpgradeResponse> {
    return this.fn.upgrade(request);
  }
}
