import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  AchievementUpdateRequest,
  AchievementUpdateResponse,
  CheckInRequest,
  CheckInResponse,
  BattlePassExpRequest,
  BattlePassExpResponse,
  BattlePassClaimRequest,
  BattlePassClaimResponse,
  AchievementProgress,
} from "../../../shared/types/achieve.types.js";

export interface AchieveAdapter {
  updateAchievement(request: AchievementUpdateRequest): ApiResult<AchievementUpdateResponse>;
  checkIn(request: CheckInRequest): ApiResult<CheckInResponse>;
  addBattlePassExp(request: BattlePassExpRequest): ApiResult<BattlePassExpResponse>;
  claimBattlePass(request: BattlePassClaimRequest): ApiResult<BattlePassClaimResponse>;
}

export interface AchieveVmState {
  achievements: AchievementProgress[];
  totalPoints: number;
  checkInDay: number;
  checkedInDays: number[];
  battlePassLevel: number;
  battlePassExp: number;
  hasPremium: boolean;
  lastCheckIn: CheckInResponse | null;
  lastBattlePassClaim: BattlePassClaimResponse | null;
  errorCode?: string;
}

export class AchieveVm {
  private state: AchieveVmState = {
    achievements: [],
    totalPoints: 0,
    checkInDay: 1,
    checkedInDays: [],
    battlePassLevel: 1,
    battlePassExp: 0,
    hasPremium: false,
    lastCheckIn: null,
    lastBattlePassClaim: null,
  };

  constructor(
    private readonly adapter: AchieveAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): AchieveVmState {
    return {
      ...this.state,
      achievements: [...this.state.achievements],
      checkedInDays: [...this.state.checkedInDays],
    };
  }

  updateAchievement(achievementId: string, increment: number): AchieveVmState {
    const result = this.adapter.updateAchievement({
      meta: this.metaFactory(),
      achievementId,
      increment,
    });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    const idx = this.state.achievements.findIndex((a) => a.achievementId === achievementId);
    if (idx !== -1) {
      const newAchievements = [...this.state.achievements];
      newAchievements[idx] = result.data.achievement;
      this.state = { ...this.state, achievements: newAchievements };
    }
    return this.snapshot();
  }

  checkIn(): AchieveVmState {
    const result = this.adapter.checkIn({ meta: this.metaFactory() });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = {
      ...this.state,
      checkInDay: result.data.nextDay,
      checkedInDays: [...this.state.checkedInDays, result.data.day],
      lastCheckIn: result.data,
    };
    return this.snapshot();
  }

  addBattlePassExp(exp: number): AchieveVmState {
    const result = this.adapter.addBattlePassExp({ meta: this.metaFactory(), exp });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = {
      ...this.state,
      battlePassLevel: result.data.newLevel,
      battlePassExp: result.data.currentExp,
    };
    return this.snapshot();
  }

  claimBattlePass(level: number, passType: "free" | "premium"): AchieveVmState {
    const result = this.adapter.claimBattlePass({ meta: this.metaFactory(), level, passType });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = { ...this.state, lastBattlePassClaim: result.data };
    return this.snapshot();
  }
}
