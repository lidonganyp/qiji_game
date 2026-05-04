import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  ElementInfoRequest,
  ElementInfoResponse,
  ElementSwitchRequest,
  ElementSwitchResponse,
  ElementState
} from "../../../shared/types/element.types.js";
import {
  createElementState,
  getElementDef,
  ELEMENT_DEFINITIONS
} from "../../../shared/domain/element.js";

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakeElementCloudFunction() as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakeElementCloudFunction {
  private elementStates: Map<string, ElementState> = new Map();

  info(request: ElementInfoRequest): ApiResult<ElementInfoResponse> {
    const roleId = request.meta.roleId;
    const state = this.ensureState(roleId);

    return {
      ok: true,
      data: {
        state,
        definitions: ELEMENT_DEFINITIONS
      }
    };
  }

  switchElement(request: ElementSwitchRequest): ApiResult<ElementSwitchResponse> {
    const roleId = request.meta.roleId;
    const state = this.ensureState(roleId);
    const previousElement = state.activeElement;

    const def = getElementDef(request.targetElement);
    if (!def) {
      return { ok: false, errorCode: "ERR_INVALID_ELEMENT", messageKey: "error.invalid_element" };
    }

    state.activeElement = request.targetElement;
    this.elementStates.set(roleId, state);

    return {
      ok: true,
      data: {
        previousElement,
        newElement: request.targetElement
      }
    };
  }

  private ensureState(roleId: string): ElementState {
    if (!this.elementStates.has(roleId)) {
      this.elementStates.set(roleId, createElementState());
    }
    return this.elementStates.get(roleId)!;
  }
}
