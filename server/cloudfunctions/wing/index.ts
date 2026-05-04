import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  WingListRequest, WingListResponse,
  WingUpgradeRequest, WingUpgradeResponse,
  WingEquipRequest, WingEquipResponse
} from "../../../shared/types/wing.types.js";
import {
  createWingState,
  getWingsForClass,
  attemptWingUpgrade,
  equipWing,
  type WingState
} from "../../../shared/domain/wing.js";
import { hashSeed } from "../../../shared/domain/random.js";

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakeWingCloudFunction() as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakeWingCloudFunction {
  private wingStates = new Map<string, WingState>();
  private playerClasses = new Map<string, string>();
  private upgradeRequests = new Map<string, { targetWingId: string; response: WingUpgradeResponse }>();

  setPlayerClass(roleId: string, classReq: string): void {
    this.playerClasses.set(roleId, classReq);
  }

  private getState(roleId: string): WingState {
    let state = this.wingStates.get(roleId);
    if (!state) {
      state = createWingState();
      this.wingStates.set(roleId, state);
    }
    return state;
  }

  list(request: WingListRequest): ApiResult<WingListResponse> {
    const classReq = this.playerClasses.get(request.meta.roleId) ?? "sword";
    const state = this.getState(request.meta.roleId);
    return {
      ok: true,
      data: { state, availableWings: getWingsForClass(classReq) }
    };
  }

  upgrade(request: WingUpgradeRequest): ApiResult<WingUpgradeResponse> {
    const requestKey = `${request.meta.roleId}:${request.meta.requestId}:wing-upgrade`;
    const existing = this.upgradeRequests.get(requestKey);
    if (existing) {
      if (existing.targetWingId !== request.targetWingId) {
        return { ok: false, errorCode: "ERR_WING_IDEMPOTENCY_CONFLICT", messageKey: "error.wing_idempotency_conflict" };
      }

      return { ok: true, data: cloneWingUpgradeResponse(existing.response) };
    }

    const state = this.getState(request.meta.roleId);
    if (!state.wingId) {
      return { ok: false, errorCode: "no_wing_equipped" };
    }

    const seed = hashSeed(`${request.meta.configVersion}:wing:${request.meta.roleId}:${request.meta.requestId}:${request.targetWingId}:${state.stage}`);
    const result = attemptWingUpgrade(state, request.targetWingId, seed);

    if (result.success) {
      const classReq = this.playerClasses.get(request.meta.roleId) ?? "sword";
      const nextWing = getWingsForClass(classReq).find((w) => w.stage === result.newStage);
      const newState: WingState = {
        wingId: nextWing?.wingId ?? state.wingId,
        stage: result.newStage,
        blessValue: result.newBlessValue,
        equipped: true
      };
      this.wingStates.set(request.meta.roleId, newState);
      const response = { result, state: newState };
      this.upgradeRequests.set(requestKey, { targetWingId: request.targetWingId, response });
      return { ok: true, data: cloneWingUpgradeResponse(response) };
    }

    const newState = { ...state, blessValue: result.newBlessValue };
    this.wingStates.set(request.meta.roleId, newState);
    const response = { result, state: newState };
    this.upgradeRequests.set(requestKey, { targetWingId: request.targetWingId, response });
    return { ok: true, data: cloneWingUpgradeResponse(response) };
  }

  equip(request: WingEquipRequest): ApiResult<WingEquipResponse> {
    const state = this.getState(request.meta.roleId);
    const newState = equipWing(state, request.wingId);
    this.wingStates.set(request.meta.roleId, newState);
    return { ok: true, data: { state: newState } };
  }
}

function cloneWingUpgradeResponse(response: WingUpgradeResponse): WingUpgradeResponse {
  return {
    result: { ...response.result },
    state: { ...response.state }
  };
}
