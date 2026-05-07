import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  ElementInfoRequest,
  ElementInfoResponse,
  ElementSwitchRequest,
  ElementSwitchResponse,
} from "../../../shared/types/element.types.js";
import { type FakeElementCloudFunction } from "../../../server/cloudfunctions/element/index.js";

export class ElementApiAdapter {
  constructor(private readonly fn: FakeElementCloudFunction) {}
  info(req: ElementInfoRequest): ApiResult<ElementInfoResponse> {
    return this.fn.info(req);
  }
  switchElement(req: ElementSwitchRequest): ApiResult<ElementSwitchResponse> {
    return this.fn.switchElement(req);
  }
}
