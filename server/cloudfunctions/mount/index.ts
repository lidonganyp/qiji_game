import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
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

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakeMountCloudFunction() as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakeMountCloudFunction {
  private mountStates = new Map<string, MountState>();
  private upgradeRequests = new Map<string, { mountId: string; response: MountUpgradeResponse }>();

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
    const requestKey = `${request.meta.roleId}:${request.meta.requestId}:mount-upgrade`;
    const existing = this.upgradeRequests.get(requestKey);
    if (existing) {
      if (existing.mountId !== request.mountId) {
        return { ok: false, errorCode: "ERR_MOUNT_IDEMPOTENCY_CONFLICT", messageKey: "error.mount_idempotency_conflict" };
      }

      return { ok: true, data: cloneMountUpgradeResponse(existing.response) };
    }

    const state = this.getState(request.meta.roleId);
    const result = upgradeMount(state, request.mountId);
    if (!result) {
      return { ok: false, errorCode: "mount_upgrade_failed" };
    }
    this.mountStates.set(request.meta.roleId, result.state);
    const response = { state: result.state, newLevel: result.newLevel, cost: result.cost };
    this.upgradeRequests.set(requestKey, { mountId: request.mountId, response });
    return { ok: true, data: cloneMountUpgradeResponse(response) };
  }
}

function cloneMountUpgradeResponse(response: MountUpgradeResponse): MountUpgradeResponse {
  return {
    state: {
      activeMountId: response.state.activeMountId,
      mounts: response.state.mounts.map((mount) => ({ ...mount }))
    },
    newLevel: response.newLevel,
    cost: { ...response.cost }
  };
}
