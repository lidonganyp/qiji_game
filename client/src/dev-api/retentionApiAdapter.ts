import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  TutorialCompleteRequest,
  TutorialCompleteResponse,
} from "../../../shared/types/retention.types.js";
import { type FakeRetentionCloudFunction } from "../../../server/cloudfunctions/retention/index.js";
import type { NewbieProtectionConfig } from "../../../shared/domain/retention.js";

export class RetentionApiAdapter {
  constructor(private readonly fn: FakeRetentionCloudFunction) {}

  tutorialComplete(req: TutorialCompleteRequest): ApiResult<TutorialCompleteResponse> {
    return this.fn.tutorialComplete(req);
  }

  getUnlockedFeatures(roleId: string): ApiResult<{ features: string[] }> {
    return this.fn.getUnlockedFeatures(roleId);
  }

  isFeatureUnlocked(roleId: string, feature: string): ApiResult<{ unlocked: boolean }> {
    return this.fn.isFeatureUnlocked(roleId, feature);
  }

  getNewbieProtection(): ApiResult<NewbieProtectionConfig> {
    return this.fn.getNewbieProtection();
  }
}
