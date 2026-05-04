import type { ApiResult } from "../../../shared/types/api.types.js";
import type { WorldBoss } from "../../../shared/types/world.types.js";
import {
  createBossState,
  applyDamage,
  calcBossReward,
  isBossExpired,
  isBossAttackable,
  type BossState
} from "../../../shared/domain/boss.js";

export class FakeBossCloudFunction {
  private bossConfigs: WorldBoss[] = [];
  private activeBosses: Map<string, BossState> = new Map();
  private claimedRewards: Map<string, { rank: number; rewards: Array<{ itemId: string; amount: number }> }> = new Map();

  constructor(configs?: WorldBoss[]) {
    if (configs) this.bossConfigs = configs;
  }

  spawn(request: { meta: { roleId: string }; bossId: string }): ApiResult<{ boss: BossState }> {
    const config = this.bossConfigs.find((b) => b.bossId === request.bossId);
    if (!config) return { ok: false, errorCode: "boss_not_found" };

    const existing = this.activeBosses.get(request.bossId);
    if (existing && !isBossExpired(existing, Date.now())) {
      return { ok: true, data: { boss: existing } };
    }

    const state = createBossState(config, Date.now());
    this.activeBosses.set(request.bossId, state);

    return { ok: true, data: { boss: state } };
  }

  attack(request: { meta: { roleId: string }; bossId: string; damage?: number; power?: number }): ApiResult<{ boss: BossState; damageDealt: number }> {
    try {
      const boss = this.activeBosses.get(request.bossId);
      if (!boss || !isBossAttackable(boss, Date.now())) {
        return { ok: false, errorCode: "boss_not_active" };
      }

      if (request.damage !== undefined) {
        return { ok: false, errorCode: "client_damage_rejected", messageKey: "error.client_damage_rejected" };
      }

      const damage = resolveServerDamage(request.power);
      if (damage <= 0) {
        return { ok: false, errorCode: "invalid_damage" };
      }

      const hpBefore = boss.hp;
      const updated = applyDamage(boss, request.meta.roleId, damage);
      const damageDealt = hpBefore - updated.hp;
      this.activeBosses.set(request.bossId, updated);

      return {
        ok: true,
        data: { boss: updated, damageDealt }
      };
    } catch (err) {
      return { ok: false, errorCode: "ERR_INTERNAL" };
    }
  }

  state(request: { meta: { roleId: string }; bossId: string }): ApiResult<{ boss: BossState | null }> {
    const boss = this.activeBosses.get(request.bossId);
    if (!boss || isBossExpired(boss, Date.now())) {
      return { ok: true, data: { boss: null } };
    }
    return { ok: true, data: { boss } };
  }

  reward(request: { meta: { roleId: string }; bossId: string }): ApiResult<{ rank: number; rewards: Array<{ itemId: string; amount: number }> }> {
    try {
      const claimKey = `${request.bossId}:${request.meta.roleId}`;
      const existing = this.claimedRewards.get(claimKey);
      if (existing) {
        return { ok: true, data: existing };
      }

      const boss = this.activeBosses.get(request.bossId);
      if (!boss || boss.status !== "dead") {
        return { ok: false, errorCode: "boss_not_defeated" };
      }

      const config = this.bossConfigs.find((b) => b.bossId === request.bossId);
      if (!config) return { ok: false, errorCode: "boss_config_not_found" };

      const result = calcBossReward(config.dropSystem, boss.damageMap, request.meta.roleId);
      if (result.rank <= 0) {
        return { ok: false, errorCode: "no_participation" };
      }

      this.claimedRewards.set(claimKey, result);

      return {
        ok: true,
        data: { rank: result.rank, rewards: result.rewards }
      };
    } catch (err) {
      return { ok: false, errorCode: "ERR_INTERNAL" };
    }
  }
}

function resolveServerDamage(power: number | undefined): number {
  if (!Number.isFinite(power) || power === undefined || power <= 0) {
    return 0;
  }

  return Math.max(1, Math.min(1000, Math.floor(power * 0.2)));
}
