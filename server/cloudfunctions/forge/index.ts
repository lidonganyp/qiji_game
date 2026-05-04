import { resolveForgeChoice, type ForgeChoice } from "../../../shared/domain/forge.js";
import { deterministicUnit, pickWeightedIndex } from "../../../shared/domain/random.js";
import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  ConfigRecord,
  DropGroupConfig,
  ForgeChoiceConfig,
  ForgeStageConfig
} from "../../../shared/types/config.types.js";
import type {
  ForgeChooseRequest,
  ForgeChooseResponse,
  ForgeCompleteRequest,
  ForgeCompleteResponse,
  ForgeEnterRequest,
  ForgeEnterResponse,
  ForgeReward
} from "../../../shared/types/forge.types.js";
import { InMemoryAssetStore } from "../../runtime/inMemoryAssetStore.js";

interface ForgeRunState {
  runId: string;
  stage: ForgeStageConfig;
  choices: ForgeChoiceConfig[];
  recommendedChoiceId: string;
  selectedChoiceId?: string;
}

export class FakeForgeCloudFunction {
  private readonly records: ConfigRecord[];
  private readonly runs = new Map<string, ForgeRunState>();

  constructor(
    records: ConfigRecord[],
    private readonly assetStore = new InMemoryAssetStore()
  ) {
    this.records = records;
  }

  enter(request: ForgeEnterRequest): ApiResult<ForgeEnterResponse> {
    const stage = this.findOne<ForgeStageConfig>("forge_stage_config", "stageId", request.stageId);
    if (!stage) {
      return error("ERR_CONFIG_MISSING", "error.config_missing");
    }

    const choices = this.records.filter(
      (record): record is ForgeChoiceConfig =>
        record.table === "forge_choice_config" && record.poolId === stage.choicePoolId
    );

    if (choices.length !== 3) {
      return error("ERR_BUILD_CONFIG_MISSING", "error.build_config_missing");
    }

    const runId = `${request.meta.roleId}:${stage.stageId}:${request.meta.requestId}`;
    const recommendedChoiceId = resolveRecommendedChoiceId(choices);

    this.runs.set(runId, {
      runId,
      stage,
      choices,
      recommendedChoiceId
    });

    return {
      ok: true,
      data: {
        runId,
        stageId: stage.stageId,
        stageNo: stage.stageNo,
        durationSec: stage.durationSec,
        recommendedChoiceId,
        choices: choices.map((choice) => ({
          choiceId: choice.choiceId,
          choiceType: choice.choiceType,
          textKey: choice.textKey,
          recommended: choice.choiceId === recommendedChoiceId
        }))
      }
    };
  }

  choose(request: ForgeChooseRequest): ApiResult<ForgeChooseResponse> {
    const run = this.runs.get(request.runId);
    if (!run) {
      return error("ERR_CONFIG_MISSING", "error.config_missing");
    }

    const result = resolveForgeChoice({
      choices: run.choices.map(toDomainChoice),
      seed: request.runId,
      selectedChoiceId: request.choiceId,
      recommendedChoiceId: run.recommendedChoiceId,
      timedOut: request.timedOut
    });

    run.selectedChoiceId = result.choiceId;

    return {
      ok: true,
      data: {
        runId: run.runId,
        choiceId: result.choiceId,
        source: result.source
      }
    };
  }

  complete(request: ForgeCompleteRequest): ApiResult<ForgeCompleteResponse> {
    const run = this.runs.get(request.runId);
    if (!run) {
      return error("ERR_CONFIG_MISSING", "error.config_missing");
    }

    const choiceId = run.selectedChoiceId ?? run.recommendedChoiceId;
    const dropGroup = this.findOne<DropGroupConfig>(
      "drop_group_config",
      "dropGroupId",
      run.stage.dropGroupId
    );

    if (!dropGroup) {
      return error("ERR_CONFIG_MISSING", "error.config_missing");
    }

    const rewards = resolveRewards(dropGroup, `${request.runId}:${choiceId}`);
    const grant = this.assetStore.grantRewards({
      roleId: request.meta.roleId,
      rewards,
      source: "forge",
      operationId: `forge:${request.runId}:complete`,
      createdAt: request.meta.timestamp
    });
    if (!grant.ok) {
      return error(grant.errorCode, grant.messageKey);
    }

    return {
      ok: true,
      data: {
        runId: run.runId,
        stageId: run.stage.stageId,
        choiceId,
        rewards,
        assetApplied: grant.applied,
        ledgerEntries: grant.ledgerEntries,
        assetSnapshot: grant.state,
        eventNames: ["forge_run_enter", "forge_choice", "forge_run_complete"]
      }
    };
  }

  private findOne<T extends ConfigRecord>(
    table: string,
    key: string,
    value: string
  ): T | undefined {
    return this.records.find((record): record is T => record.table === table && record[key] === value);
  }
}

function toDomainChoice(choice: ForgeChoiceConfig): ForgeChoice {
  return {
    choiceId: choice.choiceId,
    choiceType: choice.choiceType,
    weight: choice.weight
  };
}

function resolveRecommendedChoiceId(choices: readonly ForgeChoiceConfig[]): string {
  return choices.reduce((best, choice) => {
    if (choice.weight !== best.weight) {
      return choice.weight > best.weight ? choice : best;
    }

    return choice.choiceId < best.choiceId ? choice : best;
  }).choiceId;
}

function resolveRewards(dropGroup: DropGroupConfig, seed: string): ForgeReward[] {
  const index = pickWeightedIndex(dropGroup.entries, seed);
  const entry = dropGroup.entries[index];
  const amount = resolveRewardAmount(entry, `${seed}:amount`);

  return [
    {
      itemId: entry.itemId,
      amount,
      bindRule: entry.bindRule ?? "bound"
    }
  ];
}

function resolveRewardAmount(
  entry: DropGroupConfig["entries"][number],
  seed: string
): number {
  const minAmount = entry.minAmount ?? entry.maxAmount ?? 1;
  const maxAmount = entry.maxAmount ?? minAmount;

  if (maxAmount <= minAmount) {
    return minAmount;
  }

  return minAmount + Math.floor(deterministicUnit(seed) * (maxAmount - minAmount + 1));
}

function error<T>(errorCode: string, messageKey: string): ApiResult<T> {
  return {
    ok: false,
    errorCode,
    messageKey
  };
}
