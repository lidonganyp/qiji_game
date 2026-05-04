import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  TutorialCompleteRequest,
  TutorialCompleteResponse,
  TutorialStepId
} from "../../../shared/types/retention.types.js";
import {
  getNextTutorialStep,
  isTutorialComplete,
  getUnlockedFeatures,
  isFeatureUnlocked,
  NEWBIE_PROTECTION,
  type NewbieProtectionConfig
} from "../../../shared/domain/retention.js";
import { InMemoryAssetStore } from "../../runtime/inMemoryAssetStore.js";
import { applyRewardAssets } from "../../runtime/rewardAssets.js";

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakeRetentionCloudFunction() as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakeRetentionCloudFunction {
  private tutorialProgress: Map<string, string[]> = new Map();
  private startTimes: Map<string, number> = new Map();
  private tutorialCompleteRequests = new Map<string, { stepId: TutorialStepId; response: TutorialCompleteResponse }>();

  constructor(private readonly assetStore = new InMemoryAssetStore()) {}

  initPlayer(roleId: string, startTime: number): void {
    this.startTimes.set(roleId, startTime);
    if (!this.tutorialProgress.has(roleId)) {
      this.tutorialProgress.set(roleId, []);
    }
  }

  tutorialComplete(request: TutorialCompleteRequest): ApiResult<TutorialCompleteResponse> {
    const roleId = request.meta.roleId;
    const requestKey = `${roleId}:${request.meta.requestId}:tutorial-complete`;
    const existing = this.tutorialCompleteRequests.get(requestKey);
    if (existing) {
      if (existing.stepId !== request.stepId) {
        return { ok: false, errorCode: "tutorial_idempotency_conflict", messageKey: "error.tutorial_idempotency_conflict" };
      }
      return { ok: true, data: cloneTutorialCompleteResponse(existing.response) };
    }

    const completed = this.tutorialProgress.get(roleId) ?? [];

    if (completed.includes(request.stepId)) {
      return { ok: false, errorCode: "step_already_completed" };
    }

    const rewards = [{ itemId: "gold", amount: 100, bindRule: "bound" as const }];
    const assets = applyRewardAssets({
      assetStore: this.assetStore,
      roleId,
      rewards,
      source: "retention",
      operationId: `retention:tutorial:${roleId}:${request.stepId}`,
      createdAt: request.meta.timestamp
    });
    if (!assets.ok || !assets.data) {
      return { ok: false, errorCode: assets.errorCode, messageKey: assets.messageKey };
    }

    const newCompleted = [...completed, request.stepId];
    this.tutorialProgress.set(roleId, newCompleted);

    const nextStep = getNextTutorialStep(newCompleted);
    const allCompleted = isTutorialComplete(newCompleted);

    const response = {
      stepId: request.stepId,
      rewards,
      ...assets.data,
      nextStep: nextStep as TutorialStepId | undefined,
      allCompleted
    };
    this.tutorialCompleteRequests.set(requestKey, { stepId: request.stepId, response });

    return { ok: true, data: cloneTutorialCompleteResponse(response) };
  }

  getUnlockedFeatures(roleId: string): ApiResult<{ features: string[] }> {
    const startTime = this.startTimes.get(roleId);
    if (!startTime) return { ok: false, errorCode: "player_not_initialized" };

    const minutesSinceStart = (Date.now() - startTime) / 60000;
    const features = getUnlockedFeatures(minutesSinceStart);

    return { ok: true, data: { features } };
  }

  isFeatureUnlocked(roleId: string, feature: string): ApiResult<{ unlocked: boolean }> {
    const startTime = this.startTimes.get(roleId);
    if (!startTime) return { ok: false, errorCode: "player_not_initialized" };

    const minutesSinceStart = (Date.now() - startTime) / 60000;
    const unlocked = isFeatureUnlocked(feature, minutesSinceStart);

    return { ok: true, data: { unlocked } };
  }

  getNewbieProtection(): ApiResult<NewbieProtectionConfig> {
    return { ok: true, data: NEWBIE_PROTECTION };
  }
}

function cloneTutorialCompleteResponse(response: TutorialCompleteResponse): TutorialCompleteResponse {
  return {
    stepId: response.stepId,
    rewards: response.rewards.map((reward) => ({ ...reward })),
    assetApplied: response.assetApplied,
    ledgerEntries: response.ledgerEntries.map((entry) => ({ ...entry })),
    assetSnapshot: {
      roleId: response.assetSnapshot.roleId,
      balances: { ...response.assetSnapshot.balances },
      inventory: response.assetSnapshot.inventory.map((stack) => ({ ...stack })),
      equipment: response.assetSnapshot.equipment.map((equipment) => ({
        ...equipment,
        affixes: equipment.affixes.map((affix) => ({ ...affix })),
        buildTags: [...equipment.buildTags]
      })),
      ledger: response.assetSnapshot.ledger.map((entry) => ({ ...entry })),
      appliedOperations: [...response.assetSnapshot.appliedOperations]
    },
    nextStep: response.nextStep,
    allCompleted: response.allCompleted
  };
}
