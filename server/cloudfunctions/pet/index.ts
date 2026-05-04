import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  PetListRequest, PetListResponse,
  PetActivateRequest, PetActivateResponse,
  PetUpgradeRequest, PetUpgradeResponse
} from "../../../shared/types/pet.types.js";
import {
  createPetState,
  addPet,
  activatePet,
  upgradePet,
  PET_DEFINITIONS,
  type PetState
} from "../../../shared/domain/pet.js";

export class FakePetCloudFunction {
  private petStates = new Map<string, PetState>();

  private getState(roleId: string): PetState {
    let state = this.petStates.get(roleId);
    if (!state) {
      state = createPetState();
      this.petStates.set(roleId, state);
    }
    return state;
  }

  grantPet(roleId: string, petId: string): void {
    const state = this.getState(roleId);
    this.petStates.set(roleId, addPet(state, petId));
  }

  list(request: PetListRequest): ApiResult<PetListResponse> {
    const state = this.getState(request.meta.roleId);
    return { ok: true, data: { state, availablePets: PET_DEFINITIONS } };
  }

  activate(request: PetActivateRequest): ApiResult<PetActivateResponse> {
    const state = this.getState(request.meta.roleId);
    const newState = activatePet(state, request.petId);
    this.petStates.set(request.meta.roleId, newState);
    return { ok: true, data: { state: newState } };
  }

  upgrade(request: PetUpgradeRequest): ApiResult<PetUpgradeResponse> {
    const state = this.getState(request.meta.roleId);
    const result = upgradePet(state, request.petId);
    if (!result) {
      return { ok: false, errorCode: "pet_upgrade_failed" };
    }
    this.petStates.set(request.meta.roleId, result.state);
    return { ok: true, data: { state: result.state, newLevel: result.newLevel, cost: result.cost } };
  }
}
