import type { ApiResult } from "../../../shared/types/api.types.js";
import { type FakePetCloudFunction } from "../../../server/cloudfunctions/pet/index.js";
import type {
  PetListRequest,
  PetListResponse,
  PetActivateRequest,
  PetActivateResponse,
  PetUpgradeRequest,
  PetUpgradeResponse,
} from "../../../shared/types/pet.types.js";

export class PetApiAdapter {
  constructor(private readonly fn: FakePetCloudFunction) {}

  list(request: PetListRequest): ApiResult<PetListResponse> {
    return this.fn.list(request);
  }

  activate(request: PetActivateRequest): ApiResult<PetActivateResponse> {
    return this.fn.activate(request);
  }

  upgrade(request: PetUpgradeRequest): ApiResult<PetUpgradeResponse> {
    return this.fn.upgrade(request);
  }
}
