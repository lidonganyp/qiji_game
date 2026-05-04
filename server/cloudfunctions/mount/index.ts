import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  MountListRequest, MountListResponse,
  MountActivateRequest, MountActivateResponse,
  MountUpgradeRequest, MountUpgradeResponse
} from "../../../shared/types/mount.types.js";
import {
  createMountState,
  addMount,
  activateMount,
  upgradeMount,
  MOUNT_DEFINITIONS,
  type MountState
} from "../../../shared/domain/mount.js";

export class FakeMountCloudFunction {
  private mountStates = new Map<string, MountState>();

  private getState(roleId: string): MountState {
    let state = this.mountStates.get(roleId);
    if (!state) {
      state = createMountState();
      this.mountStates.set(roleId, state);
    }
    return state;
  }

  grantMount(roleId: string, mountId: string): void {
    const state = this.getState(roleId);
    this.mountStates.set(roleId, addMount(state, mountId));
  }

  list(request: MountListRequest): ApiResult<MountListResponse> {
    const state = this.getState(request.meta.roleId);
    return { ok: true, data: { state, availableMounts: MOUNT_DEFINITIONS } };
  }

  activate(request: MountActivateRequest): ApiResult<MountActivateResponse> {
    const state = this.getState(request.meta.roleId);
    const newState = activateMount(state, request.mountId);
    this.mountStates.set(request.meta.roleId, newState);
    return { ok: true, data: { state: newState } };
  }

  upgrade(request: MountUpgradeRequest): ApiResult<MountUpgradeResponse> {
    const state = this.getState(request.meta.roleId);
    const result = upgradeMount(state, request.mountId);
    if (!result) {
      return { ok: false, errorCode: "mount_upgrade_failed" };
    }
    this.mountStates.set(request.meta.roleId, result.state);
    return { ok: true, data: { state: result.state, newLevel: result.newLevel, cost: result.cost } };
  }
}
