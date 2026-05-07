import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type { AssetLedgerEntry, PlayerAssetState } from "../../../shared/types/asset.types.js";
import type { BossState } from "../../../shared/domain/boss.js";

interface BossRewardResponse {
  rank: number;
  rewards: Array<{ itemId: string; amount: number }>;
  assetApplied: boolean;
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
}

export interface BossAdapter {
  spawn(request: { meta: { roleId: string }; bossId: string }): ApiResult<{ boss: BossState }>;
  attack(request: {
    meta: { roleId: string };
    bossId: string;
    power: number;
  }): ApiResult<{ boss: BossState; damageDealt: number }>;
  state(request: {
    meta: { roleId: string };
    bossId: string;
  }): ApiResult<{ boss: BossState | null }>;
  reward(request: {
    meta: { roleId: string; timestamp?: number };
    bossId: string;
  }): ApiResult<BossRewardResponse>;
}

export type BossVmStatus = "idle" | "spawned" | "fighting" | "dead" | "rewarded" | "error";

export interface BossVmState {
  status: BossVmStatus;
  boss: BossState | null;
  lastReward: BossRewardResponse | null;
  errorCode?: string;
}

export class BossVm {
  private state: BossVmState = { status: "idle", boss: null, lastReward: null };

  constructor(
    private readonly adapter: BossAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): BossVmState {
    return { ...this.state };
  }

  spawn(bossId: string): BossVmState {
    const result = this.adapter.spawn({ meta: this.metaFactory(), bossId });
    if (!result.ok || !result.data) {
      this.state = { status: "error", boss: null, lastReward: null, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = { status: "spawned", boss: result.data.boss, lastReward: null };
    return this.snapshot();
  }

  attack(bossId: string, power: number): BossVmState {
    const result = this.adapter.attack({ meta: this.metaFactory(), bossId, power });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    const newStatus = result.data.boss.status === "dead" ? "dead" : "fighting";
    this.state = { ...this.state, status: newStatus, boss: result.data.boss };
    return this.snapshot();
  }

  checkState(bossId: string): BossVmState {
    const result = this.adapter.state({ meta: this.metaFactory(), bossId });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    if (!result.data.boss) {
      this.state = { status: "idle", boss: null, lastReward: null };
    } else {
      const newStatus = result.data.boss.status === "dead" ? "dead" : "fighting";
      this.state = { ...this.state, status: newStatus, boss: result.data.boss };
    }
    return this.snapshot();
  }

  claimReward(bossId: string): BossVmState {
    const result = this.adapter.reward({ meta: this.metaFactory(), bossId });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = { ...this.state, status: "rewarded", lastReward: result.data };
    return this.snapshot();
  }
}
