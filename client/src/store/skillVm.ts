import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  SkillListRequest,
  SkillListResponse,
  SkillUpgradeRequest,
  SkillUpgradeResponse,
  SkillCastRequest,
  SkillCastResponse,
  SkillCastContext,
  PlayerSkill,
  SkillUpgradeInfo,
  ActiveBuff,
} from "../../../shared/types/skill.types.js";

export interface SkillAdapter {
  list(request: SkillListRequest): ApiResult<SkillListResponse>;
  upgrade(request: SkillUpgradeRequest): ApiResult<SkillUpgradeResponse>;
  cast(request: SkillCastRequest): ApiResult<SkillCastResponse>;
}

export interface SkillVmState {
  skills: PlayerSkill[];
  activeBuffs: ActiveBuff[];
  availableUpgrades: SkillUpgradeInfo[];
  lastCastResult: SkillCastResponse | null;
  errorCode?: string;
}

export class SkillVm {
  private state: SkillVmState = {
    skills: [],
    activeBuffs: [],
    availableUpgrades: [],
    lastCastResult: null,
  };

  constructor(
    private readonly adapter: SkillAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): SkillVmState {
    return {
      ...this.state,
      skills: [...this.state.skills],
      activeBuffs: [...this.state.activeBuffs],
      availableUpgrades: [...this.state.availableUpgrades],
    };
  }

  load(): SkillVmState {
    const result = this.adapter.list({ meta: this.metaFactory() });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = {
      skills: result.data.skills,
      activeBuffs: result.data.activeBuffs,
      availableUpgrades: result.data.availableUpgrades,
      lastCastResult: null,
    };
    return this.snapshot();
  }

  upgrade(skillId: string): SkillVmState {
    const result = this.adapter.upgrade({ meta: this.metaFactory(), skillId });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    return this.load();
  }

  cast(skillId: string, context: SkillCastContext): SkillVmState {
    const result = this.adapter.cast({ meta: this.metaFactory(), skillId, context });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = { ...this.state, lastCastResult: result.data };
    return this.snapshot();
  }
}
