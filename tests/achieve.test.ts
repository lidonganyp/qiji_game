import { describe, expect, it } from "vitest";
import {
  createAchievementState,
  createCheckInState,
  createBattlePassState,
  updateAchievement,
  setAchievementProgress,
  checkIn,
  addBattlePassExp,
  claimBattlePassReward,
} from "../shared/domain/achieve.js";
import { FakeAchieveCloudFunction } from "../server/cloudfunctions/achieve/index.js";
import { InMemoryAssetStore } from "../server/runtime/inMemoryAssetStore.js";

describe("shared/domain achieve", () => {
  describe("createAchievementState", () => {
    it("creates progress for all achievements", () => {
      const state = createAchievementState();
      expect(state.achievements.length).toBeGreaterThan(0);
      expect(state.totalPoints).toBe(0);
    });

    it("all achievements start at 0", () => {
      const state = createAchievementState();
      for (const a of state.achievements) {
        expect(a.currentValue).toBe(0);
        expect(a.completedTiers).toHaveLength(0);
      }
    });
  });

  describe("updateAchievement", () => {
    it("increments achievement value", () => {
      const state = createAchievementState();
      const result = updateAchievement(state, "ach_total_chops", 500);
      const ach = result.state.achievements.find((a) => a.achievementId === "ach_total_chops")!;
      expect(ach.currentValue).toBe(500);
    });

    it("completes tier when target reached", () => {
      const state = createAchievementState();
      const result = updateAchievement(state, "ach_total_chops", 1000);
      expect(result.newlyCompletedTiers).toContain(1);
      expect(result.state.totalPoints).toBe(10);
    });

    it("completes multiple tiers at once", () => {
      const state = createAchievementState();
      const result = updateAchievement(state, "ach_total_chops", 15000);
      expect(result.newlyCompletedTiers).toContain(1);
      expect(result.newlyCompletedTiers).toContain(2);
    });

    it("does not re-complete already completed tiers", () => {
      const state = createAchievementState();
      const first = updateAchievement(state, "ach_total_chops", 1000);
      expect(first.newlyCompletedTiers).toContain(1);

      const second = updateAchievement(first.state, "ach_total_chops", 500);
      expect(second.newlyCompletedTiers).toHaveLength(0);
    });

    it("returns unchanged for unknown achievement", () => {
      const state = createAchievementState();
      const result = updateAchievement(state, "unknown_ach", 100);
      expect(result.newlyCompletedTiers).toHaveLength(0);
    });

    it("ignores non-positive increments", () => {
      const state = createAchievementState();
      const result = updateAchievement(state, "ach_total_chops", -100);
      const ach = result.state.achievements.find((a) => a.achievementId === "ach_total_chops")!;

      expect(ach.currentValue).toBe(0);
      expect(result.newlyCompletedTiers).toHaveLength(0);
    });
  });

  describe("setAchievementProgress", () => {
    it("sets max-style progress without decreasing it", () => {
      const state = createAchievementState();
      const first = setAchievementProgress(state, "ach_max_combo", 60);
      const second = setAchievementProgress(first.state, "ach_max_combo", 20);
      const ach = second.state.achievements.find((a) => a.achievementId === "ach_max_combo")!;

      expect(first.newlyCompletedTiers).toEqual([1]);
      expect(ach.currentValue).toBe(60);
      expect(second.newlyCompletedTiers).toHaveLength(0);
    });
  });

  describe("checkIn", () => {
    it("returns reward for first check-in", () => {
      const state = createCheckInState();
      const now = Date.now();
      const result = checkIn(state, now);

      expect(result.reward).not.toBeNull();
      expect(result.reward!.day).toBe(1);
      expect(result.state.currentDay).toBe(2);
    });

    it("blocks duplicate check-in same day", () => {
      const state = createCheckInState();
      const now = Date.now();
      const first = checkIn(state, now);
      const second = checkIn(first.state, now + 1000);

      expect(second.reward).toBeNull();
    });

    it("allows check-in next day", () => {
      const state = createCheckInState();
      const now = Date.now();
      const first = checkIn(state, now);
      const nextDay = now + 86400000;
      const second = checkIn(first.state, nextDay);

      expect(second.reward).not.toBeNull();
      expect(second.reward!.day).toBe(2);
    });

    it("wraps around after day 7", () => {
      const state = createCheckInState();
      state.currentDay = 7;
      state.lastCheckInAt = Date.now() - 86400000;
      const now = Date.now();
      const result = checkIn(state, now);

      expect(result.reward).not.toBeNull();
      expect(result.state.currentDay).toBe(1);
    });
  });

  describe("addBattlePassExp", () => {
    it("adds exp to battle pass and levels up", () => {
      const state = createBattlePassState("season_001");
      const result = addBattlePassExp(state, 500);

      expect(result.state.currentLevel).toBeGreaterThan(1);
      expect(result.state.currentExp).toBeGreaterThanOrEqual(0);
    });

    it("levels up when exp threshold reached", () => {
      const state = createBattlePassState("season_001");
      const result = addBattlePassExp(state, 2000);

      expect(result.state.currentLevel).toBeGreaterThan(1);
      expect(result.newUnlocks.length).toBeGreaterThan(0);
    });

    it("caps at max level", () => {
      const state = createBattlePassState("season_001");
      state.currentLevel = 50;
      const result = addBattlePassExp(state, 10000);

      expect(result.state.currentLevel).toBe(50);
    });

    it("ignores non-positive battle pass exp", () => {
      const state = createBattlePassState("season_001");
      const result = addBattlePassExp(state, -100);

      expect(result.state).toBe(state);
      expect(result.newUnlocks).toHaveLength(0);
    });
  });

  describe("claimBattlePassReward", () => {
    it("claims free reward at unlocked level", () => {
      const state = createBattlePassState("season_001");
      state.currentLevel = 5;
      const result = claimBattlePassReward(state, 1, "free");

      expect(result.rewards.length).toBeGreaterThan(0);
    });

    it("rejects already claimed reward", () => {
      const state = createBattlePassState("season_001");
      state.currentLevel = 5;
      const first = claimBattlePassReward(state, 1, "free");
      const second = claimBattlePassReward(first.state, 1, "free");

      expect(second.rewards).toHaveLength(0);
    });

    it("rejects premium reward without premium", () => {
      const state = createBattlePassState("season_001");
      state.currentLevel = 5;
      const result = claimBattlePassReward(state, 1, "premium");

      expect(result.rewards).toHaveLength(0);
    });
  });

  describe("FakeAchieveCloudFunction", () => {
    const meta = {
      requestId: "ach-cloud-001",
      roleId: "role_ach_cloud_001",
      configVersion: "2026.05.03.001",
      timestamp: 1777800000000,
      nonce: "achieve",
    };

    it("rejects invalid and unknown achievement updates", () => {
      const achieve = new FakeAchieveCloudFunction();

      expect(
        achieve.updateAchievement({ meta, achievementId: "ach_total_chops", increment: 0 }),
      ).toMatchObject({
        ok: false,
        errorCode: "ERR_INVALID_ACHIEVEMENT_INCREMENT",
      });
      expect(
        achieve.updateAchievement({
          meta: { ...meta, requestId: "ach-cloud-unknown" },
          achievementId: "unknown_ach",
          increment: 1,
        }),
      ).toMatchObject({ ok: false, errorCode: "ERR_ACHIEVEMENT_NOT_FOUND" });
    });

    it("keeps repeated achievement updates idempotent", () => {
      const achieve = new FakeAchieveCloudFunction();

      const first = achieve.updateAchievement({
        meta,
        achievementId: "ach_total_chops",
        increment: 500,
      });
      const second = achieve.updateAchievement({
        meta,
        achievementId: "ach_total_chops",
        increment: 500,
      });

      expect(first).toEqual(second);
      expect(first.data?.achievement.currentValue).toBe(500);
    });

    it("rejects conflicting achievement idempotency keys", () => {
      const achieve = new FakeAchieveCloudFunction();
      expect(
        achieve.updateAchievement({ meta, achievementId: "ach_total_chops", increment: 500 }).ok,
      ).toBe(true);

      expect(
        achieve.updateAchievement({ meta, achievementId: "ach_boss_kills", increment: 1 }),
      ).toMatchObject({
        ok: false,
        errorCode: "ERR_ACHIEVEMENT_IDEMPOTENCY_CONFLICT",
      });
    });

    it("keeps repeated battle pass exp updates idempotent", () => {
      const achieve = new FakeAchieveCloudFunction();
      const bpMeta = { ...meta, requestId: "bp-exp-001" };

      const first = achieve.addBattlePassExp({ meta: bpMeta, exp: 500 });
      const second = achieve.addBattlePassExp({ meta: bpMeta, exp: 500 });

      expect(first).toEqual(second);
      expect(first.data?.newLevel).toBeGreaterThan(1);
    });

    it("rejects invalid and conflicting battle pass exp updates", () => {
      const achieve = new FakeAchieveCloudFunction();
      const bpMeta = { ...meta, requestId: "bp-exp-conflict" };

      expect(achieve.addBattlePassExp({ meta: bpMeta, exp: 0 })).toMatchObject({
        ok: false,
        errorCode: "ERR_INVALID_BP_EXP",
      });
      expect(achieve.addBattlePassExp({ meta: bpMeta, exp: 100 }).ok).toBe(true);
      expect(achieve.addBattlePassExp({ meta: bpMeta, exp: 200 })).toMatchObject({
        ok: false,
        errorCode: "ERR_BP_IDEMPOTENCY_CONFLICT",
      });
    });

    it("applies achievement tier rewards to the asset ledger", () => {
      const assetStore = new InMemoryAssetStore();
      const achieve = new FakeAchieveCloudFunction(assetStore);

      const result = achieve.updateAchievement({
        meta: { ...meta, requestId: "ach-tier-reward" },
        achievementId: "ach_total_chops",
        increment: 1000,
      });

      expect(result.ok).toBe(true);
      expect(result.data?.assetApplied).toBe(true);
      expect(result.data?.assetSnapshot.inventory).toEqual([
        { itemId: "gold_pouch_01", amount: 1, bindRule: "bound" },
      ]);
      expect(assetStore.getSnapshot(meta.roleId).ledger[0]).toMatchObject({ source: "achieve" });
    });

    it("applies check-in and battle pass rewards to the asset ledger", () => {
      const assetStore = new InMemoryAssetStore();
      const achieve = new FakeAchieveCloudFunction(assetStore);

      const checkIn = achieve.doCheckIn({ meta: { ...meta, requestId: "check-in-asset" } });
      const battlePass = achieve.claimBattlePass({
        meta: { ...meta, requestId: "bp-claim-asset" },
        level: 1,
        passType: "free",
      });

      expect(checkIn.ok).toBe(true);
      expect(checkIn.data?.assetApplied).toBe(true);
      expect(battlePass.ok).toBe(true);
      expect(battlePass.data?.assetApplied).toBe(true);
      expect(assetStore.getSnapshot(meta.roleId).ledger).toHaveLength(2);
    });
  });
});
