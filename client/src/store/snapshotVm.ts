import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  SnapshotGetRequest,
  SnapshotGetResponse,
  RoleSnapshot,
} from "../../../shared/types/snapshot.types.js";
import type {
  AssetStack,
  EquipmentSlotView,
  InventorySummary,
} from "../../../shared/types/asset.types.js";

export interface SnapshotAdapter {
  get(request: SnapshotGetRequest): ApiResult<SnapshotGetResponse>;
}

export interface SnapshotVmState {
  role: RoleSnapshot | null;
  balances: Record<string, number>;
  inventorySummary: InventorySummary | null;
  inventory: AssetStack[];
  equipmentSlots: EquipmentSlotView[];
  errorCode?: string;
}

export class SnapshotVm {
  private state: SnapshotVmState = {
    role: null,
    balances: {},
    inventorySummary: null,
    inventory: [],
    equipmentSlots: [],
  };

  constructor(
    private readonly adapter: SnapshotAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): SnapshotVmState {
    return {
      ...this.state,
      inventory: [...this.state.inventory],
      equipmentSlots: [...this.state.equipmentSlots],
    };
  }

  load(lastLedgerSeq?: number): SnapshotVmState {
    const result = this.adapter.get({ meta: this.metaFactory(), lastLedgerSeq });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = {
      role: result.data.role,
      balances: result.data.balances,
      inventorySummary: result.data.inventorySummary,
      inventory: result.data.inventory,
      equipmentSlots: result.data.equipment.slots,
    };
    return this.snapshot();
  }
}
