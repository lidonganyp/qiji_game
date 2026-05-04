import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
import type { ApiResult } from "../../../shared/types/api.types.js";
import type { ConfigRecord, RebirthConfig } from "../../../shared/types/config.types.js";
import type {
  RebirthInfoRequest,
  RebirthInfoResponse,
  RebirthAttemptRequest,
  RebirthAttemptResponse,
  RebirthDefinition
} from "../../../shared/types/rebirth.types.js";
import { createRebirthState, canRebirth, attemptRebirth } from "../../../shared/domain/rebirth.js";

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakeRebirthCloudFunction([]) as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakeRebirthCloudFunction {
  private rebirthStates: Map<string, ReturnType<typeof createRebirthState>> = new Map();
  private playerLevels: Map<string, number> = new Map();

  constructor(private readonly records: ConfigRecord[]) {}

  setPlayerLevel(roleId: string, level: number): void {
    this.playerLevels.set(roleId, level);
  }

  info(request: RebirthInfoRequest): ApiResult<RebirthInfoResponse> {
    const roleId = request.meta.roleId;
    const state = this.ensureState(roleId);
    const playerLevel = this.playerLevels.get(roleId) ?? 1;
    const nextDef = this.getNextRebirth(state.rebirthLevel);

    let canRebirthResult = { can: false, missing: ["no_next_rebirth"] as string[] };
    if (nextDef) {
      canRebirthResult = canRebirth(state, nextDef, playerLevel, true);
    }

    return {
      ok: true,
      data: {
        current: state,
        nextRebirth: nextDef,
        canRebirth: canRebirthResult.can,
        missingRequirements: canRebirthResult.missing
      }
    };
  }

  attempt(request: RebirthAttemptRequest): ApiResult<RebirthAttemptResponse> {
    try {
      const roleId = request.meta.roleId;
      const state = this.ensureState(roleId);
      const playerLevel = this.playerLevels.get(roleId) ?? 1;
      const nextDef = this.getNextRebirth(state.rebirthLevel);

      if (!nextDef) {
        return { ok: false, errorCode: "ERR_NO_NEXT_REBIRTH", messageKey: "error.no_next_rebirth" };
      }

      const check = canRebirth(state, nextDef, playerLevel, true);
      if (!check.can) {
        return { ok: false, errorCode: "ERR_REBIRTH_REQUIREMENTS", messageKey: "error.rebirth_requirements" };
      }

      const seed = `${request.meta.configVersion}:rebirth:${roleId}:${nextDef.rebirthLevel}`;
      const result = attemptRebirth(state, nextDef, request.useProtectionCharm, seed);

      if (!result.success) {
        return {
          ok: true,
          data: {
            success: false,
            previousLevel: state.rebirthLevel,
            newLevel: state.rebirthLevel,
            attrBonusGained: 0,
            newComboLimit: state.comboLimit,
            unlockedMaps: [],
            newExpMultiplier: state.expMultiplier
          }
        };
      }

      this.rebirthStates.set(roleId, result.newState);
      this.playerLevels.set(roleId, 1);

      return {
        ok: true,
        data: {
          success: true,
          previousLevel: state.rebirthLevel,
          newLevel: result.newState.rebirthLevel,
          attrBonusGained: nextDef.attrBonus,
          newComboLimit: result.newState.comboLimit,
          unlockedMaps: nextDef.unlockMaps,
          newExpMultiplier: result.newState.expMultiplier
        }
      };
    } catch (err) {
      return { ok: false, errorCode: "ERR_INTERNAL", messageKey: "error.internal" };
    }
  }

  private ensureState(roleId: string) {
    if (!this.rebirthStates.has(roleId)) {
      this.rebirthStates.set(roleId, createRebirthState());
    }
    return this.rebirthStates.get(roleId)!;
  }

  private getNextRebirth(currentLevel: number): RebirthDefinition | null {
    const config = this.records.find(
      (r): r is RebirthConfig =>
        r.table === "rebirth_config" && (r as RebirthConfig).rebirthLevel === currentLevel + 1
    ) as RebirthConfig | undefined;

    if (!config) return null;

    return {
      rebirthLevel: config.rebirthLevel,
      name: config.name,
      levelRequirement: config.levelRequirement,
      equipRequirement: config.equipRequirement,
      pillCost: config.pillCost,
      attrBonus: config.attrBonus,
      comboLimit: config.comboLimit,
      unlockMaps: config.unlockMaps,
      successRate: config.successRate,
      expMultiplier: config.expMultiplier
    };
  }
}
