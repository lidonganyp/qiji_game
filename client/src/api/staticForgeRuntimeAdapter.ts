import type { ApiResult } from "../../../shared/types/api.types.js";
import type { PlayerAssetState } from "../../../shared/types/asset.types.js";
import type {
  ForgeChooseRequest,
  ForgeChooseResponse,
  ForgeCompleteRequest,
  ForgeCompleteResponse,
  ForgeEnterRequest,
  ForgeEnterResponse,
} from "../../../shared/types/forge.types.js";
import type { ForgePrototypeAdapter } from "../store/forgePrototypeVm.js";

interface RuntimeRun {
  runId: string;
  selectedChoiceId?: string;
}

export class StaticForgeRuntimeAdapter implements ForgePrototypeAdapter {
  private readonly runs = new Map<string, RuntimeRun>();
  private completed = false;

  enter(request: ForgeEnterRequest): ApiResult<ForgeEnterResponse> {
    const runId = `${request.meta.roleId}:${request.stageId}:${request.meta.requestId}`;
    this.runs.set(runId, { runId });

    return {
      ok: true,
      data: {
        runId,
        stageId: request.stageId,
        stageNo: 1,
        durationSec: 30,
        recommendedChoiceId: "forge_choice_thunder_001",
        choices: [
          {
            choiceId: "forge_choice_thunder_001",
            choiceType: "attack",
            textKey: "forge.choice.thunder",
            recommended: true,
          },
          {
            choiceId: "forge_choice_drop_001",
            choiceType: "drop",
            textKey: "forge.choice.drop",
            recommended: false,
          },
          {
            choiceId: "forge_choice_refine_001",
            choiceType: "refine",
            textKey: "forge.choice.refine",
            recommended: false,
          },
        ],
      },
    };
  }

  choose(request: ForgeChooseRequest): ApiResult<ForgeChooseResponse> {
    const run = this.runs.get(request.runId);
    if (!run) {
      return error("ERR_FORGE_RUN_MISSING");
    }

    const choiceId = request.choiceId ?? "forge_choice_thunder_001";
    run.selectedChoiceId = choiceId;

    return {
      ok: true,
      data: {
        runId: request.runId,
        choiceId,
        source: request.choiceId ? "manual" : "recommended_timeout",
      },
    };
  }

  complete(request: ForgeCompleteRequest): ApiResult<ForgeCompleteResponse> {
    const run = this.runs.get(request.runId);
    if (!run) {
      return error("ERR_FORGE_RUN_MISSING");
    }

    const assetApplied = !this.completed;
    this.completed = true;

    return {
      ok: true,
      data: {
        runId: request.runId,
        stageId: "forge_stage_001",
        choiceId: run.selectedChoiceId ?? "forge_choice_thunder_001",
        rewards: [{ itemId: "item_lingshi", amount: 32, bindRule: "bound" }],
        assetApplied,
        ledgerEntries: assetApplied
          ? [
              {
                ledgerId: `forge:${request.runId}:complete:0`,
                roleId: request.meta.roleId,
                source: "forge",
                operationId: `forge:${request.runId}:complete`,
                itemId: "item_lingshi",
                amount: 32,
                bindRule: "bound",
                createdAt: request.meta.timestamp,
              },
            ]
          : [],
        assetSnapshot: snapshot(request.meta.roleId),
        eventNames: ["forge_run_enter", "forge_choice", "forge_run_complete"],
      },
    };
  }
}

function snapshot(roleId: string): PlayerAssetState {
  return {
    roleId,
    balances: { item_lingshi: 32 },
    inventory: [],
    equipment: [],
    ledger: [
      {
        ledgerId: "runtime-forge-complete:0",
        roleId,
        source: "forge",
        operationId: "runtime-forge-complete",
        itemId: "item_lingshi",
        amount: 32,
        bindRule: "bound",
        createdAt: 1777800000000,
      },
    ],
    appliedOperations: ["runtime-forge-complete"],
  };
}

function error<T>(errorCode: string): ApiResult<T> {
  return {
    ok: false,
    errorCode,
    messageKey: "error.config_missing",
  };
}
