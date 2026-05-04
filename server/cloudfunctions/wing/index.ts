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

export class FakeWingCloudFunction {
  private wingStates = new Map<string, WingState>();
  private playerClasses = new Map<string, string>();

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
    const state = this.getState(request.meta.roleId);
    if (!state.wingId) {
      return { ok: false, errorCode: "no_wing_equipped" };
    }

    const seed = Math.floor(Math.random() * 10000);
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
      return { ok: true, data: { result, state: newState } };
    }

    const newState = { ...state, blessValue: result.newBlessValue };
    this.wingStates.set(request.meta.roleId, newState);
    return { ok: true, data: { result, state: newState } };
  }

  equip(request: WingEquipRequest): ApiResult<WingEquipResponse> {
    const state = this.getState(request.meta.roleId);
    const newState = equipWing(state, request.wingId);
    this.wingStates.set(request.meta.roleId, newState);
    return { ok: true, data: { state: newState } };
  }
}
