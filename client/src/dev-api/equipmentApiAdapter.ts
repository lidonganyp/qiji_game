import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  EquipmentListRequest,
  EquipmentListResponse,
  EquipmentEquipRequest,
  EquipmentUnequipRequest,
  EquipmentDecomposeRequest,
  EquipmentDecomposeResponse,
  EquipmentMutationResponse,
} from "../../../shared/types/equipment.types.js";
import { type FakeEquipmentCloudFunction } from "../../../server/cloudfunctions/equipment/index.js";

export class EquipmentApiAdapter {
  constructor(private readonly fn: FakeEquipmentCloudFunction) {}
  list(req: EquipmentListRequest): ApiResult<EquipmentListResponse> {
    return this.fn.list(req);
  }
  equip(req: EquipmentEquipRequest): ApiResult<EquipmentMutationResponse> {
    return this.fn.equip(req);
  }
  unequip(req: EquipmentUnequipRequest): ApiResult<EquipmentMutationResponse> {
    return this.fn.unequip(req);
  }
  decompose(req: EquipmentDecomposeRequest): ApiResult<EquipmentDecomposeResponse> {
    return this.fn.decompose(req);
  }
}
