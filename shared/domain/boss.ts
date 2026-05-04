import type { WorldBoss, BossPhase, BossDropSystem } from "../types/world.types.js";

export interface BossState {
  bossId: string;
  hp: number;
  maxHp: number;
  currentPhase: number;
  participants: number;
  damageMap: Record<string, number>;
  startedAt: number;
  expiresAt: number;
  status: "alive" | "dead" | "expired";
}

export function createBossState(boss: WorldBoss, now: number): BossState {
  const maxHp = Number.isFinite(boss.maxHp) && boss.maxHp > 0 ? Math.floor(boss.maxHp) : 10000;
  return {
    bossId: boss.bossId,
    hp: maxHp,
    maxHp,
    currentPhase: 0,
    participants: 0,
    damageMap: {},
    startedAt: now,
    expiresAt: now + boss.surviveMinutes * 60 * 1000,
    status: "alive"
  };
}

export function getCurrentPhase(boss: WorldBoss, hpPercent: number): BossPhase {
  let currentPhase = boss.phases[0];
  for (const phase of boss.phases) {
    if (hpPercent * 100 <= phase.hpPercent) {
      currentPhase = phase;
    }
  }
  return currentPhase;
}

export function applyDamage(state: BossState, playerId: string, damage: number): BossState {
  if (state.status !== "alive") return state;
  if (!Number.isFinite(damage) || damage <= 0) return state;

  const resolvedDamage = Math.min(Math.floor(damage), state.hp);

  const newHp = Math.max(0, state.hp - resolvedDamage);
  const newDamageMap = { ...state.damageMap };
  const isNewParticipant = newDamageMap[playerId] === undefined;
  newDamageMap[playerId] = (newDamageMap[playerId] ?? 0) + resolvedDamage;

  return {
    ...state,
    hp: newHp,
    participants: state.participants + (isNewParticipant ? 1 : 0),
    damageMap: newDamageMap,
    status: newHp <= 0 ? "dead" : "alive"
  };
}

export function getHpPercent(state: BossState): number {
  return state.maxHp > 0 ? state.hp / state.maxHp : 0;
}

export function calcBossReward(
  dropSystem: BossDropSystem,
  damageMap: Record<string, number>,
  playerId: string,
  options: { lastHitPlayerId?: string; randomUnit?: (seed: string) => number } = {}
): { rank: number; rewards: Array<{ itemId: string; amount: number }> } {
  const sorted = Object.entries(damageMap)
    .sort(([, a], [, b]) => b - a);

  const rank = sorted.findIndex(([id]) => id === playerId) + 1;
  if (rank === 0) return { rank: 0, rewards: [] };

  const rewards = dropSystem.participationRewards.map((itemId) => ({ itemId, amount: 1 }));
  const tier = dropSystem.rankRewards.find((r) => rank <= r.topN);
  if (tier && shouldDropRankBonus(tier.bonusDropRate, playerId, rank, options.randomUnit)) {
    rewards.push(...tier.bonusItems.map((itemId) => ({ itemId, amount: 1 })));
  }

  if (options.lastHitPlayerId === playerId) {
    rewards.push(...dropSystem.lastHitRewards.map((itemId) => ({ itemId, amount: 1 })));
  }

  return { rank, rewards };
}

function shouldDropRankBonus(
  bonusDropRate: number,
  playerId: string,
  rank: number,
  randomUnit: ((seed: string) => number) | undefined
): boolean {
  if (bonusDropRate >= 1) return true;
  if (bonusDropRate <= 0) return false;

  const roll = randomUnit ? randomUnit(`boss_reward:${playerId}:${rank}`) : 0;
  return roll < bonusDropRate;
}

export function isBossExpired(state: BossState, now: number): boolean {
  return now > state.expiresAt || state.status === "expired";
}

export function isBossAttackable(state: BossState, now: number): boolean {
  return state.status === "alive" && !isBossExpired(state, now);
}
