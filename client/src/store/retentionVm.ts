import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  TutorialCompleteRequest,
  TutorialCompleteResponse,
  TutorialStepId,
} from "../../../shared/types/retention.types.js";
import type { NewbieProtectionConfig } from "../../../shared/domain/retention.js";

export interface RetentionAdapter {
  tutorialComplete(request: TutorialCompleteRequest): ApiResult<TutorialCompleteResponse>;
  getUnlockedFeatures(roleId: string): ApiResult<{ features: string[] }>;
  isFeatureUnlocked(roleId: string, feature: string): ApiResult<{ unlocked: boolean }>;
  getNewbieProtection(): ApiResult<NewbieProtectionConfig>;
}

export interface RetentionVmState {
  completedSteps: TutorialStepId[];
  unlockedFeatures: string[];
  newbieProtection: NewbieProtectionConfig | null;
  lastTutorialResult: TutorialCompleteResponse | null;
  errorCode?: string;
}

export class RetentionVm {
  private state: RetentionVmState = {
    completedSteps: [],
    unlockedFeatures: [],
    newbieProtection: null,
    lastTutorialResult: null,
  };

  constructor(
    private readonly adapter: RetentionAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): RetentionVmState {
    return {
      ...this.state,
      completedSteps: [...this.state.completedSteps],
      unlockedFeatures: [...this.state.unlockedFeatures],
    };
  }

  completeTutorialStep(stepId: TutorialStepId): RetentionVmState {
    const result = this.adapter.tutorialComplete({ meta: this.metaFactory(), stepId });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = {
      ...this.state,
      completedSteps: [...this.state.completedSteps, stepId],
      lastTutorialResult: result.data,
    };
    return this.snapshot();
  }

  loadUnlockedFeatures(roleId: string): RetentionVmState {
    const result = this.adapter.getUnlockedFeatures(roleId);
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = { ...this.state, unlockedFeatures: result.data.features };
    return this.snapshot();
  }

  loadNewbieProtection(): RetentionVmState {
    const result = this.adapter.getNewbieProtection();
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = { ...this.state, newbieProtection: result.data };
    return this.snapshot();
  }
}
