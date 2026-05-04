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

export class FakeRetentionCloudFunction {
  private tutorialProgress: Map<string, string[]> = new Map();
  private startTimes: Map<string, number> = new Map();

  initPlayer(roleId: string, startTime: number): void {
    this.startTimes.set(roleId, startTime);
    if (!this.tutorialProgress.has(roleId)) {
      this.tutorialProgress.set(roleId, []);
    }
  }

  tutorialComplete(request: TutorialCompleteRequest): ApiResult<TutorialCompleteResponse> {
    const roleId = request.meta.roleId;
    const completed = this.tutorialProgress.get(roleId) ?? [];

    if (completed.includes(request.stepId)) {
      return { ok: false, errorCode: "step_already_completed" };
    }

    const newCompleted = [...completed, request.stepId];
    this.tutorialProgress.set(roleId, newCompleted);

    const nextStep = getNextTutorialStep(newCompleted);
    const allCompleted = isTutorialComplete(newCompleted);

    return {
      ok: true,
      data: {
        stepId: request.stepId,
        rewards: [{ itemId: "gold", amount: 100, bindRule: "bound" }],
        assetApplied: true,
        ledgerEntries: [],
        assetSnapshot: {
          roleId,
          balances: {},
          inventory: [],
          equipment: [],
          ledger: [],
          appliedOperations: []
        },
        nextStep: nextStep as TutorialStepId | undefined,
        allCompleted
      }
    };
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
