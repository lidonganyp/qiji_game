import { describe, it, expect } from "vitest";
import {
  createBossState,
  applyDamage,
  getHpPercent,
  calcBossReward,
  isBossExpired,
  isBossAttackable,
  getCurrentPhase,
} from "../shared/domain/boss.js";
import type { WorldBoss, BossPhase, BossDropSystem } from "../shared/types/world.types.js";

const SAMPLE_PHASES: BossPhase[] = [
  { hpPercent: 100, skillName: "冰霜吐息", skillDesc: "冰系范围伤害" },
  { hpPercent: 70, skillName: "寒冰护甲", skillDesc: "防御提升" },
  { hpPercent: 40, skillName: "狂暴", skillDesc: "攻击力大幅提升" },
  { hpPercent: 10, skillName: "终局狂暴", skillDesc: "极限攻击" },
];

const SAMPLE_DROP_SYSTEM: BossDropSystem = {
  participationRewards: ["item_boss_token_01"],
  rankRewards: [
    { topN: 1, bonusDropRate: 0.5, bonusItems: ["item_legendary_chest_01"] },
    { topN: 3, bonusDropRate: 0.3, bonusItems: ["item_purple_chest_01"] },
    { topN: 10, bonusDropRate: 0.1, bonusItems: ["item_blue_chest_01"] },
  ],
  lastHitRewards: ["item_title_progress_01"],
};

const SAMPLE_BOSS: WorldBoss = {
  bossId: "WB001",
  name: "冰霜巨龙·赛伦",
  level: 120,
  maxHp: 10000,
  appearanceDesc: "冰翼遮天",
  statTraits: "高冰抗，火弱点",
  elementWeakness: "fire",
  elementResist: "ice",
  phases: SAMPLE_PHASES,
  spawnSchedule: { times: ["12:30", "18:30"] },
  surviveMinutes: 30,
  dropSystem: SAMPLE_DROP_SYSTEM,
};

describe("boss domain", () => {
  describe("createBossState", () => {
    it("creates boss state with configured hp", () => {
      const state = createBossState(SAMPLE_BOSS, 1000);
      expect(state.bossId).toBe("WB001");
      expect(state.hp).toBe(10000);
      expect(state.maxHp).toBe(10000);
      expect(state.status).toBe("alive");
      expect(state.participants).toBe(0);
      expect(state.damageMap).toEqual({});
    });

    it("sets expiresAt based on surviveMinutes", () => {
      const now = 1000;
      const state = createBossState(SAMPLE_BOSS, now);
      expect(state.expiresAt).toBe(now + 30 * 60 * 1000);
    });
  });

  describe("applyDamage", () => {
    it("applies damage and tracks participant", () => {
      const state = createBossState(SAMPLE_BOSS, 1000);
      const result = applyDamage(state, "player1", 1000);
      expect(result.hp).toBe(9000);
      expect(result.damageMap.player1).toBe(1000);
      expect(result.participants).toBe(1);
    });

    it("accumulates damage from same player", () => {
      let state = createBossState(SAMPLE_BOSS, 1000);
      state = applyDamage(state, "player1", 1000);
      state = applyDamage(state, "player1", 2000);
      expect(state.hp).toBe(7000);
      expect(state.damageMap.player1).toBe(3000);
      expect(state.participants).toBe(1);
    });

    it("tracks multiple participants", () => {
      let state = createBossState(SAMPLE_BOSS, 1000);
      state = applyDamage(state, "player1", 1000);
      state = applyDamage(state, "player2", 2000);
      expect(state.participants).toBe(2);
    });

    it("transitions to dead when hp reaches 0", () => {
      let state = createBossState(SAMPLE_BOSS, 1000);
      state = applyDamage(state, "player1", 10000);
      expect(state.hp).toBe(0);
      expect(state.status).toBe("dead");
    });

    it("does not overkill beyond 0", () => {
      let state = createBossState(SAMPLE_BOSS, 1000);
      state = applyDamage(state, "player1", 99999);
      expect(state.hp).toBe(0);
      expect(state.damageMap.player1).toBe(10000);
    });

    it("ignores damage on dead boss", () => {
      let state = createBossState(SAMPLE_BOSS, 1000);
      state = applyDamage(state, "player1", 10000);
      expect(state.status).toBe("dead");
      state = applyDamage(state, "player2", 1000);
      expect(state.damageMap.player2).toBeUndefined();
    });

    it("ignores zero or negative damage", () => {
      const state = createBossState(SAMPLE_BOSS, 1000);
      const result = applyDamage(state, "player1", 0);
      expect(result.hp).toBe(10000);
      expect(result.damageMap.player1).toBeUndefined();
    });

    it("ignores NaN damage", () => {
      const state = createBossState(SAMPLE_BOSS, 1000);
      const result = applyDamage(state, "player1", NaN);
      expect(result.hp).toBe(10000);
    });
  });

  describe("getHpPercent", () => {
    it("returns 1.0 for full hp", () => {
      const state = createBossState(SAMPLE_BOSS, 1000);
      expect(getHpPercent(state)).toBeCloseTo(1.0);
    });

    it("returns 0.5 for half hp", () => {
      let state = createBossState(SAMPLE_BOSS, 1000);
      state = applyDamage(state, "p1", 5000);
      expect(getHpPercent(state)).toBeCloseTo(0.5);
    });

    it("returns 0 for dead boss", () => {
      let state = createBossState(SAMPLE_BOSS, 1000);
      state = applyDamage(state, "p1", 10000);
      expect(getHpPercent(state)).toBe(0);
    });
  });

  describe("getCurrentPhase", () => {
    it("returns first phase at full hp", () => {
      const phase = getCurrentPhase(SAMPLE_BOSS, 1.0);
      expect(phase.hpPercent).toBe(100);
    });

    it("returns second phase at 70%", () => {
      const phase = getCurrentPhase(SAMPLE_BOSS, 0.7);
      expect(phase.hpPercent).toBe(70);
    });

    it("returns third phase at 40%", () => {
      const phase = getCurrentPhase(SAMPLE_BOSS, 0.4);
      expect(phase.hpPercent).toBe(40);
    });

    it("returns last phase at 5%", () => {
      const phase = getCurrentPhase(SAMPLE_BOSS, 0.05);
      expect(phase.hpPercent).toBe(10);
    });
  });

  describe("calcBossReward", () => {
    it("gives rank 1 reward for top damager", () => {
      const damageMap = { player1: 5000, player2: 3000, player3: 2000 };
      const result = calcBossReward(SAMPLE_DROP_SYSTEM, damageMap, "player1", {
        randomUnit: () => 0,
      });
      expect(result.rank).toBe(1);
      expect(result.rewards.map((reward) => reward.itemId)).toEqual([
        "item_boss_token_01",
        "item_legendary_chest_01",
      ]);
    });

    it("gives participation reward for non-ranked player", () => {
      const damageMap: Record<string, number> = {};
      for (let i = 1; i <= 15; i++) {
        damageMap[`player${i}`] = 1000 - i * 10;
      }
      damageMap["player16"] = 10;
      const result = calcBossReward(SAMPLE_DROP_SYSTEM, damageMap, "player16");
      expect(result.rank).toBe(16);
      expect(result.rewards).toEqual([{ itemId: "item_boss_token_01", amount: 1 }]);
    });

    it("respects rank bonus drop rate", () => {
      const damageMap = { player1: 5000 };
      const missed = calcBossReward(SAMPLE_DROP_SYSTEM, damageMap, "player1", {
        randomUnit: () => 0.99,
      });
      const hit = calcBossReward(SAMPLE_DROP_SYSTEM, damageMap, "player1", {
        randomUnit: () => 0.1,
      });

      expect(missed.rewards.map((reward) => reward.itemId)).toEqual(["item_boss_token_01"]);
      expect(hit.rewards.map((reward) => reward.itemId)).toEqual([
        "item_boss_token_01",
        "item_legendary_chest_01",
      ]);
    });

    it("adds last-hit rewards for the final hitter", () => {
      const damageMap = { player1: 5000, player2: 3000 };
      const result = calcBossReward(SAMPLE_DROP_SYSTEM, damageMap, "player2", {
        lastHitPlayerId: "player2",
        randomUnit: () => 1,
      });

      expect(result.rewards.map((reward) => reward.itemId)).toContain("item_title_progress_01");
    });

    it("returns empty for player not in damage map", () => {
      const damageMap = { player1: 5000 };
      const result = calcBossReward(SAMPLE_DROP_SYSTEM, damageMap, "player2");
      expect(result.rank).toBe(0);
      expect(result.rewards).toEqual([]);
    });
  });

  describe("isBossExpired", () => {
    it("returns false before expiry", () => {
      const state = createBossState(SAMPLE_BOSS, 1000);
      expect(isBossExpired(state, 1000 + 29 * 60 * 1000)).toBe(false);
    });

    it("returns true after expiry", () => {
      const state = createBossState(SAMPLE_BOSS, 1000);
      expect(isBossExpired(state, 1000 + 31 * 60 * 1000)).toBe(true);
    });

    it("returns true for expired status", () => {
      const state: ReturnType<typeof createBossState> = {
        ...createBossState(SAMPLE_BOSS, 1000),
        status: "expired",
      };
      expect(isBossExpired(state, 1000)).toBe(true);
    });
  });

  describe("isBossAttackable", () => {
    it("returns true for alive and not expired", () => {
      const state = createBossState(SAMPLE_BOSS, 1000);
      expect(isBossAttackable(state, 1000 + 1000)).toBe(true);
    });

    it("returns false for dead boss", () => {
      let state = createBossState(SAMPLE_BOSS, 1000);
      state = applyDamage(state, "p1", 10000);
      expect(isBossAttackable(state, 1000 + 1000)).toBe(false);
    });

    it("returns false for expired boss", () => {
      const state = createBossState(SAMPLE_BOSS, 1000);
      expect(isBossAttackable(state, 1000 + 31 * 60 * 1000)).toBe(false);
    });
  });
});
