import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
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

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakePetCloudFunction() as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakePetCloudFunction {
  private petStates = new Map<string, PetState>();
  private upgradeRequests = new Map<string, { petId: string; response: PetUpgradeResponse }>();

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
    const requestKey = `${request.meta.roleId}:${request.meta.requestId}:pet-upgrade`;
    const existing = this.upgradeRequests.get(requestKey);
    if (existing) {
      if (existing.petId !== request.petId) {
        return { ok: false, errorCode: "ERR_PET_IDEMPOTENCY_CONFLICT", messageKey: "error.pet_idempotency_conflict" };
      }

      return { ok: true, data: clonePetUpgradeResponse(existing.response) };
    }

    const state = this.getState(request.meta.roleId);
    const result = upgradePet(state, request.petId);
    if (!result) {
      return { ok: false, errorCode: "pet_upgrade_failed" };
    }
    this.petStates.set(request.meta.roleId, result.state);
    const response = { state: result.state, newLevel: result.newLevel, cost: result.cost };
    this.upgradeRequests.set(requestKey, { petId: request.petId, response });
    return { ok: true, data: clonePetUpgradeResponse(response) };
  }
}

function clonePetUpgradeResponse(response: PetUpgradeResponse): PetUpgradeResponse {
  return {
    state: {
      activePetId: response.state.activePetId,
      pets: response.state.pets.map((pet) => ({ ...pet }))
    },
    newLevel: response.newLevel,
    cost: { ...response.cost }
  };
}
