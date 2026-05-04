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

export class FakeQiCloudFunction {
  private qiStates: Map<string, QiState> = new Map();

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
    const state = this.ensureState(roleId);
    const cost = getSkillQiCost(request.skillId, request.skillLevel);

    if (!canAffordQi(state, cost)) {
      return { ok: false, errorCode: "ERR_INSUFFICIENT_QI", messageKey: "error.insufficient_qi" };
    }

    const qiBefore = state.currentQi;
    const newState = consumeQi(state, cost);
    this.qiStates.set(roleId, newState);

    return {
      ok: true,
      data: {
        success: true,
        qiBefore,
        qiAfter: newState.currentQi,
        actualCost: qiBefore - newState.currentQi
      }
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
