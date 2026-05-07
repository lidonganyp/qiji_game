import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  EquipmentListRequest,
  EquipmentListResponse,
  EquipmentEquipRequest,
  EquipmentUnequipRequest,
  EquipmentDecomposeRequest,
  EquipmentDecomposeResponse,
  EquipmentMutationResponse,
} from "../../../shared/types/equipment.types.js";
import type {
  EquipmentInstance,
  EquipmentSlotView,
  InventorySummary,
} from "../../../shared/types/asset.types.js";

export interface EquipmentAdapter {
  list(request: EquipmentListRequest): ApiResult<EquipmentListResponse>;
  equip(request: EquipmentEquipRequest): ApiResult<EquipmentMutationResponse>;
  unequip(request: EquipmentUnequipRequest): ApiResult<EquipmentMutationResponse>;
  decompose(request: EquipmentDecomposeRequest): ApiResult<EquipmentDecomposeResponse>;
}

export interface EquipmentVmState {
  slots: EquipmentSlotView[];
  backpack: EquipmentInstance[];
  inventorySummary: InventorySummary | null;
  lastMutation: EquipmentMutationResponse | null;
  lastDecompose: EquipmentDecomposeResponse | null;
  errorCode?: string;
}

export class EquipmentVm {
  private state: EquipmentVmState = {
    slots: [],
    backpack: [],
    inventorySummary: null,
    lastMutation: null,
    lastDecompose: null,
  };

  constructor(
    private readonly adapter: EquipmentAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): EquipmentVmState {
    return {
      ...this.state,
      slots: [...this.state.slots],
      backpack: [...this.state.backpack],
    };
  }

  load(): EquipmentVmState {
    const result = this.adapter.list({ meta: this.metaFactory() });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = {
      slots: result.data.slots,
      backpack: result.data.backpack,
      inventorySummary: result.data.inventorySummary,
      lastMutation: null,
      lastDecompose: null,
    };
    return this.snapshot();
  }

  equip(equipId: string): EquipmentVmState {
    const result = this.adapter.equip({ meta: this.metaFactory(), equipId });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = { ...this.state, lastMutation: result.data };
    this.load();
    this.state = { ...this.state, lastMutation: result.data };
    return this.snapshot();
  }

  unequip(equipId: string): EquipmentVmState {
    const result = this.adapter.unequip({ meta: this.metaFactory(), equipId });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = { ...this.state, lastMutation: result.data };
    this.load();
    this.state = { ...this.state, lastMutation: result.data };
    return this.snapshot();
  }

  decompose(equipIds: string[]): EquipmentVmState {
    const result = this.adapter.decompose({ meta: this.metaFactory(), equipIds });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = { ...this.state, lastDecompose: result.data };
    this.load();
    this.state = { ...this.state, lastDecompose: result.data };
    return this.snapshot();
  }
}
