import type { ApiResult } from "../../../shared/types/api.types.js";
import { FakeBossCloudFunction } from "../../../server/cloudfunctions/boss/index.js";
import type { BossState } from "../../../shared/domain/boss.js";

export class BossApiAdapter {
  constructor(private readonly fn: FakeBossCloudFunction) {}

  spawn(req: { meta: { roleId: string }; bossId: string }): ApiResult<{ boss: BossState }> {
    return this.fn.spawn(req);
  }

  attack(req: { meta: { roleId: string }; bossId: string; power: number }): ApiResult<{ boss: BossState; damageDealt: number }> {
    return this.fn.attack(req);
  }

  state(req: { meta: { roleId: string }; bossId: string }): ApiResult<{ boss: BossState | null }> {
    return this.fn.state(req);
  }

  reward(req: { meta: { roleId: string }; bossId: string }): ApiResult<{ rank: number; rewards: Array<{ itemId: string; amount: number }> }> {
    return this.fn.reward(req);
  }
}
