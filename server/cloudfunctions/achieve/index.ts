import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  AchievementUpdateRequest,
  AchievementUpdateResponse,
  AchievementState,
  CheckInRequest,
  CheckInResponse,
  CheckInState,
  BattlePassExpRequest,
  BattlePassExpResponse,
  BattlePassClaimRequest,
  BattlePassClaimResponse,
  BattlePassState
} from "../../../shared/types/achieve.types.js";
import {
  createAchievementState,
  createCheckInState,
  createBattlePassState,
  updateAchievement,
  checkIn,
  addBattlePassExp,
  claimBattlePassReward,
  ACHIEVEMENT_DEFINITIONS,
  CHECK_IN_REWARDS
} from "../../../shared/domain/achieve.js";

export class FakeAchieveCloudFunction {
  private achieveStates: Map<string, AchievementState> = new Map();
  private checkInStates: Map<string, CheckInState> = new Map();
  private battlePassStates: Map<string, BattlePassState> = new Map();
  private achievementUpdateRequests = new Map<string, { achievementId: string; increment: number; response: AchievementUpdateResponse }>();
  private battlePassExpRequests = new Map<string, { exp: number; response: BattlePassExpResponse }>();

  updateAchievement(request: AchievementUpdateRequest): ApiResult<AchievementUpdateResponse> {
    const roleId = request.meta.roleId;
    const requestKey = `${roleId}:${request.meta.requestId}:achievement-update`;
    const existing = this.achievementUpdateRequests.get(requestKey);
    if (existing) {
      if (existing.achievementId !== request.achievementId || existing.increment !== request.increment) {
        return { ok: false, errorCode: "ERR_ACHIEVEMENT_IDEMPOTENCY_CONFLICT", messageKey: "error.achievement_idempotency_conflict" };
      }

      return { ok: true, data: cloneAchievementUpdateResponse(existing.response) };
    }

    if (!Number.isInteger(request.increment) || request.increment <= 0) {
      return { ok: false, errorCode: "ERR_INVALID_ACHIEVEMENT_INCREMENT", messageKey: "error.invalid_achievement_increment" };
    }

    const state = this.ensureAchieveState(roleId);
    const result = updateAchievement(state, request.achievementId, request.increment);

    this.achieveStates.set(roleId, result.state);

    const rewards = result.newlyCompletedTiers.map((tier) => {
      const def = ACHIEVEMENT_DEFINITIONS.find((d) => d.achievementId === request.achievementId);
      const tierDef = def?.tiers.find((t) => t.tier === tier);
      return {
        tier,
        items: tierDef?.rewards ?? [],
        title: tierDef?.titleReward
      };
    });

    const achievement = result.state.achievements.find((a) => a.achievementId === request.achievementId);
    if (!achievement) {
      return { ok: false, errorCode: "ERR_ACHIEVEMENT_NOT_FOUND", messageKey: "error.achievement_not_found" };
    }

    const response = {
      achievement,
      newlyCompletedTiers: result.newlyCompletedTiers,
      rewards
    };
    this.achievementUpdateRequests.set(requestKey, { achievementId: request.achievementId, increment: request.increment, response });

    return { ok: true, data: cloneAchievementUpdateResponse(response) };
  }

  doCheckIn(request: CheckInRequest): ApiResult<CheckInResponse> {
    const roleId = request.meta.roleId;
    const state = this.ensureCheckInState(roleId);
    const result = checkIn(state, request.meta.timestamp);

    if (!result.reward) {
      return { ok: false, errorCode: "ERR_ALREADY_CHECKED_IN", messageKey: "error.already_checked_in" };
    }

    this.checkInStates.set(roleId, result.state);

    return {
      ok: true,
      data: {
        day: result.reward.day,
        rewards: result.reward.rewards,
        isSpecial: result.reward.isSpecial,
        nextDay: result.state.currentDay
      }
    };
  }

  addBattlePassExp(request: BattlePassExpRequest): ApiResult<BattlePassExpResponse> {
    const roleId = request.meta.roleId;
    const requestKey = `${roleId}:${request.meta.requestId}:battle-pass-exp`;
    const existing = this.battlePassExpRequests.get(requestKey);
    if (existing) {
      if (existing.exp !== request.exp) {
        return { ok: false, errorCode: "ERR_BP_IDEMPOTENCY_CONFLICT", messageKey: "error.bp_idempotency_conflict" };
      }

      return { ok: true, data: cloneBattlePassExpResponse(existing.response) };
    }

    if (!Number.isInteger(request.exp) || request.exp <= 0) {
      return { ok: false, errorCode: "ERR_INVALID_BP_EXP", messageKey: "error.invalid_bp_exp" };
    }

    const state = this.ensureBattlePassState(roleId);
    const previousLevel = state.currentLevel;
    const result = addBattlePassExp(state, request.exp);

    this.battlePassStates.set(roleId, result.state);
    const response = {
      previousLevel,
      newLevel: result.state.currentLevel,
      currentExp: result.state.currentExp,
      newUnlocks: result.newUnlocks
    };
    this.battlePassExpRequests.set(requestKey, { exp: request.exp, response });

    return { ok: true, data: cloneBattlePassExpResponse(response) };
  }

  claimBattlePass(request: BattlePassClaimRequest): ApiResult<BattlePassClaimResponse> {
    const roleId = request.meta.roleId;
    const state = this.ensureBattlePassState(roleId);
    const result = claimBattlePassReward(state, request.level, request.passType);

    if (result.rewards.length === 0) {
      return { ok: false, errorCode: "ERR_BP_ALREADY_CLAIMED", messageKey: "error.bp_already_claimed" };
    }

    this.battlePassStates.set(roleId, result.state);

    return {
      ok: true,
      data: {
        level: request.level,
        passType: request.passType,
        rewards: result.rewards
      }
    };
  }

  private ensureAchieveState(roleId: string): AchievementState {
    if (!this.achieveStates.has(roleId)) {
      this.achieveStates.set(roleId, createAchievementState());
    }
    return this.achieveStates.get(roleId)!;
  }

  private ensureCheckInState(roleId: string): CheckInState {
    if (!this.checkInStates.has(roleId)) {
      this.checkInStates.set(roleId, createCheckInState());
    }
    return this.checkInStates.get(roleId)!;
  }

  private ensureBattlePassState(roleId: string): BattlePassState {
    if (!this.battlePassStates.has(roleId)) {
      this.battlePassStates.set(roleId, createBattlePassState("season_001"));
    }
    return this.battlePassStates.get(roleId)!;
  }
}

function cloneAchievementUpdateResponse(response: AchievementUpdateResponse): AchievementUpdateResponse {
  return {
    achievement: {
      ...response.achievement,
      completedTiers: [...response.achievement.completedTiers]
    },
    newlyCompletedTiers: [...response.newlyCompletedTiers],
    rewards: response.rewards.map((reward) => ({
      ...reward,
      items: reward.items.map((item) => ({ ...item }))
    }))
  };
}

function cloneBattlePassExpResponse(response: BattlePassExpResponse): BattlePassExpResponse {
  return {
    previousLevel: response.previousLevel,
    newLevel: response.newLevel,
    currentExp: response.currentExp,
    newUnlocks: response.newUnlocks.map((unlock) => ({
      ...unlock,
      freeRewards: unlock.freeRewards.map((reward) => ({ ...reward })),
      premiumRewards: unlock.premiumRewards.map((reward) => ({ ...reward }))
    }))
  };
}
