import type { ApiResult } from "../../../shared/types/api.types.js";
import { type FakeWingCloudFunction } from "../../../server/cloudfunctions/wing/index.js";
import type {
  WingListRequest,
  WingListResponse,
  WingUpgradeRequest,
  WingUpgradeResponse,
  WingEquipRequest,
  WingEquipResponse,
} from "../../../shared/types/wing.types.js";

export class WingApiAdapter {
  constructor(private readonly fn: FakeWingCloudFunction) {}

  list(request: WingListRequest): ApiResult<WingListResponse> {
    return this.fn.list(request);
  }

  upgrade(request: WingUpgradeRequest): ApiResult<WingUpgradeResponse> {
    return this.fn.upgrade(request);
  }

  equip(request: WingEquipRequest): ApiResult<WingEquipResponse> {
    return this.fn.equip(request);
  }
}
