import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  MountListRequest,
  MountListResponse,
  MountActivateRequest,
  MountActivateResponse,
  MountUpgradeRequest,
  MountUpgradeResponse,
  MountState,
} from "../../../shared/types/mount.types.js";

export interface MountAdapter {
  list(request: MountListRequest): ApiResult<MountListResponse>;
  activate(request: MountActivateRequest): ApiResult<MountActivateResponse>;
  upgrade(request: MountUpgradeRequest): ApiResult<MountUpgradeResponse>;
}

export interface MountVmState {
  state: MountState | null;
  availableMounts: { mountId: string; name: string; quality: string; maxLevel: number }[];
  errorCode?: string;
}

export class MountVm {
  private vmState: MountVmState = { state: null, availableMounts: [] };

  constructor(
    private readonly adapter: MountAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): MountVmState {
    return { ...this.vmState };
  }

  load(): MountVmState {
    const result = this.adapter.list({ meta: this.metaFactory() });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.vmState = {
      state: result.data.state,
      availableMounts: result.data.availableMounts.map((m) => ({
        mountId: m.mountId,
        name: m.name,
        quality: m.quality,
        maxLevel: m.maxLevel,
      })),
    };
    return this.snapshot();
  }

  activate(mountId: string): MountVmState {
    const result = this.adapter.activate({ meta: this.metaFactory(), mountId });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.vmState = { ...this.vmState, state: result.data.state };
    return this.snapshot();
  }

  upgrade(mountId: string): MountVmState {
    const result = this.adapter.upgrade({ meta: this.metaFactory(), mountId });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.vmState = { ...this.vmState, state: result.data.state };
    return this.snapshot();
  }
}
