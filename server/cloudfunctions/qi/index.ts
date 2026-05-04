import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  QiInfoRequest,
  QiInfoResponse,
  QiConsumeRequest,
  QiConsumeResponse,
  QiRegenRequest,
  QiRegenResponse,
  QiState
} from "../../../shared/types/qi.types.js";
import {
  createQiState,
  getSkillQiCost,
  canAffordQi,
  consumeQi,
  regenQi,
  DEFAULT_SKILL_QI_COSTS
} from "../../../shared/domain/qi.js";

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakeQiCloudFunction() as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakeQiCloudFunction {
  private qiStates: Map<string, QiState> = new Map();
  private consumeRequests = new Map<string, { skillId: string; skillLevel: number; response: QiConsumeResponse }>();

  info(request: QiInfoRequest): ApiResult<QiInfoResponse> {
    const roleId = request.meta.roleId;
    const state = this.ensureState(roleId);

    return {
      ok: true,
      data: {
        state,
        skillCosts: DEFAULT_SKILL_QI_COSTS
      }
    };
  }

  consume(request: QiConsumeRequest): ApiResult<QiConsumeResponse> {
    const roleId = request.meta.roleId;
    const requestKey = `${roleId}:${request.meta.requestId}:qi-consume`;
    const existing = this.consumeRequests.get(requestKey);
    if (existing) {
      if (existing.skillId !== request.skillId || existing.skillLevel !== request.skillLevel) {
        return { ok: false, errorCode: "ERR_QI_IDEMPOTENCY_CONFLICT", messageKey: "error.qi_idempotency_conflict" };
      }

      return { ok: true, data: { ...existing.response } };
    }

    if (!Number.isInteger(request.skillLevel) || request.skillLevel <= 0) {
      return { ok: false, errorCode: "ERR_INVALID_SKILL_LEVEL", messageKey: "error.invalid_skill_level" };
    }

    const state = this.ensureState(roleId);
    const cost = getSkillQiCost(request.skillId, request.skillLevel);
    if (cost <= 0) {
      return { ok: false, errorCode: "ERR_SKILL_NOT_FOUND", messageKey: "error.skill_not_found" };
    }

    if (!canAffordQi(state, cost)) {
      return { ok: false, errorCode: "ERR_INSUFFICIENT_QI", messageKey: "error.insufficient_qi" };
    }

    const qiBefore = state.currentQi;
    const newState = consumeQi(state, cost);
    this.qiStates.set(roleId, newState);
    const response = {
      success: true,
      qiBefore,
      qiAfter: newState.currentQi,
      actualCost: qiBefore - newState.currentQi
    };
    this.consumeRequests.set(requestKey, { skillId: request.skillId, skillLevel: request.skillLevel, response });

    return {
      ok: true,
      data: { ...response }
    };
  }

  regen(request: QiRegenRequest): ApiResult<QiRegenResponse> {
    const roleId = request.meta.roleId;
    const state = this.ensureState(roleId);
    const qiBefore = state.currentQi;
    const newState = regenQi(state, request.elapsedSec);
    this.qiStates.set(roleId, newState);

    return {
      ok: true,
      data: {
        qiBefore,
        qiAfter: newState.currentQi,
        regenAmount: newState.currentQi - qiBefore
      }
    };
  }

  private ensureState(roleId: string): QiState {
    if (!this.qiStates.has(roleId)) {
      this.qiStates.set(roleId, createQiState(150, 2));
    }
    return this.qiStates.get(roleId)!;
  }
}
