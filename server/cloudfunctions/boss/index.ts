import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
import type { ApiResult } from "../../../shared/types/api.types.js";
import type { AssetLedgerEntry, PlayerAssetState } from "../../../shared/types/asset.types.js";
import type { WorldBoss } from "../../../shared/types/world.types.js";
import {
  createBossState,
  applyDamage,
  calcBossReward,
  isBossExpired,
  isBossAttackable,
  type BossState
} from "../../../shared/domain/boss.js";
import { InMemoryAssetStore } from "../../runtime/inMemoryAssetStore.js";
import { applyRewardAssets, toBoundRewards } from "../../runtime/rewardAssets.js";

interface BossRewardResponse {
  rank: number;
  rewards: Array<{ itemId: string; amount: number }>;
  assetApplied: boolean;
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
}

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakeBossCloudFunction() as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakeBossCloudFunction {
  private bossConfigs: WorldBoss[] = [];
  private activeBosses: Map<string, BossState> = new Map();
  private claimedRewards: Map<string, BossRewardResponse> = new Map();

  constructor(configs?: WorldBoss[], private readonly assetStore = new InMemoryAssetStore()) {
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

  reward(request: { meta: { roleId: string; timestamp?: number }; bossId: string }): ApiResult<BossRewardResponse> {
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

      const assets = applyRewardAssets({
        assetStore: this.assetStore,
        roleId: request.meta.roleId,
        rewards: toBoundRewards(result.rewards),
        source: "boss",
        operationId: `boss:${request.bossId}:${request.meta.roleId}:reward`,
        createdAt: request.meta.timestamp ?? Date.now()
      });
      if (!assets.ok || !assets.data) {
        return { ok: false, errorCode: assets.errorCode, messageKey: assets.messageKey };
      }

      const response = { rank: result.rank, rewards: result.rewards, ...assets.data };

      this.claimedRewards.set(claimKey, response);

      return {
        ok: true,
        data: cloneBossRewardResponse(response)
      };
    } catch (err) {
      return { ok: false, errorCode: "ERR_INTERNAL" };
    }
  }
}

function cloneBossRewardResponse(response: BossRewardResponse): BossRewardResponse {
  return {
    rank: response.rank,
    rewards: response.rewards.map((reward) => ({ ...reward })),
    assetApplied: response.assetApplied,
    ledgerEntries: response.ledgerEntries.map((entry) => ({ ...entry })),
    assetSnapshot: {
      roleId: response.assetSnapshot.roleId,
      balances: { ...response.assetSnapshot.balances },
      inventory: response.assetSnapshot.inventory.map((stack) => ({ ...stack })),
      equipment: response.assetSnapshot.equipment.map((equipment) => ({
        ...equipment,
        affixes: equipment.affixes.map((affix) => ({ ...affix })),
        buildTags: [...equipment.buildTags]
      })),
      ledger: response.assetSnapshot.ledger.map((entry) => ({ ...entry })),
      appliedOperations: [...response.assetSnapshot.appliedOperations]
    }
  };
}

function resolveServerDamage(power: number | undefined): number {
  if (!Number.isFinite(power) || power === undefined || power <= 0) {
    return 0;
  }

  return Math.max(1, Math.min(1000, Math.floor(power * 0.2)));
}
