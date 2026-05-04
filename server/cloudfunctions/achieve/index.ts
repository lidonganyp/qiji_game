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

  updateAchievement(request: AchievementUpdateRequest): ApiResult<AchievementUpdateResponse> {
    const roleId = request.meta.roleId;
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

    return {
      ok: true,
      data: {
        achievement: result.state.achievements.find((a) => a.achievementId === request.achievementId)!,
        newlyCompletedTiers: result.newlyCompletedTiers,
        rewards
      }
    };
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
    const state = this.ensureBattlePassState(roleId);
    const previousLevel = state.currentLevel;
    const result = addBattlePassExp(state, request.exp);

    this.battlePassStates.set(roleId, result.state);

    return {
      ok: true,
      data: {
        previousLevel,
        newLevel: result.state.currentLevel,
        currentExp: result.state.currentExp,
        newUnlocks: result.newUnlocks
      }
    };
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
