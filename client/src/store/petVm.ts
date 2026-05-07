import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  PetListRequest,
  PetListResponse,
  PetActivateRequest,
  PetActivateResponse,
  PetUpgradeRequest,
  PetUpgradeResponse,
  PetState,
} from "../../../shared/types/pet.types.js";

export interface PetAdapter {
  list(request: PetListRequest): ApiResult<PetListResponse>;
  activate(request: PetActivateRequest): ApiResult<PetActivateResponse>;
  upgrade(request: PetUpgradeRequest): ApiResult<PetUpgradeResponse>;
}

export interface PetVmState {
  state: PetState | null;
  availablePets: { petId: string; name: string; quality: string; maxLevel: number }[];
  errorCode?: string;
}

export class PetVm {
  private vmState: PetVmState = { state: null, availablePets: [] };

  constructor(
    private readonly adapter: PetAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): PetVmState {
    return { ...this.vmState };
  }

  load(): PetVmState {
    const result = this.adapter.list({ meta: this.metaFactory() });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.vmState = {
      state: result.data.state,
      availablePets: result.data.availablePets.map((p) => ({
        petId: p.petId,
        name: p.name,
        quality: p.quality,
        maxLevel: p.maxLevel,
      })),
    };
    return this.snapshot();
  }

  activate(petId: string): PetVmState {
    const result = this.adapter.activate({ meta: this.metaFactory(), petId });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.vmState = { ...this.vmState, state: result.data.state };
    return this.snapshot();
  }

  upgrade(petId: string): PetVmState {
    const result = this.adapter.upgrade({ meta: this.metaFactory(), petId });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.vmState = { ...this.vmState, state: result.data.state };
    return this.snapshot();
  }
}
