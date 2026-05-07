import { describe, it, expect } from "vitest";
import {
  createLeaderboardState,
  updateLeaderboard,
  queryLeaderboard,
  getTopN,
  getLeaderboardRewards,
} from "../shared/domain/leaderboard.js";
import { FakeLeaderboardCloudFunction } from "../server/cloudfunctions/leaderboard/index.js";

describe("Leaderboard Domain", () => {
  describe("createLeaderboardState", () => {
    it("should create empty leaderboard", () => {
      const state = createLeaderboardState("power");
      expect(state.type).toBe("power");
      expect(state.entries).toEqual([]);
    });
  });

  describe("updateLeaderboard", () => {
    it("should add first entry", () => {
      const state = createLeaderboardState("power");
      const result = updateLeaderboard(state, "role1", "玩家1", 1000);
      expect(result.state.entries.length).toBe(1);
      expect(result.state.entries[0].rank).toBe(1);
      expect(result.newRank).toBe(1);
    });

    it("should rank entries by value descending", () => {
      const state = createLeaderboardState("power");
      let result = updateLeaderboard(state, "role1", "玩家1", 1000);
      result = updateLeaderboard(result.state, "role2", "玩家2", 2000);
      result = updateLeaderboard(result.state, "role3", "玩家3", 500);
      expect(result.state.entries[0].roleId).toBe("role2");
      expect(result.state.entries[0].rank).toBe(1);
      expect(result.state.entries[1].roleId).toBe("role1");
      expect(result.state.entries[2].roleId).toBe("role3");
    });

    it("should update existing entry", () => {
      const state = createLeaderboardState("power");
      let result = updateLeaderboard(state, "role1", "玩家1", 1000);
      result = updateLeaderboard(result.state, "role1", "玩家1", 3000);
      expect(result.state.entries.length).toBe(1);
      expect(result.state.entries[0].value).toBe(3000);
    });
  });

  describe("queryLeaderboard", () => {
    it("should return paged results", () => {
      let state = createLeaderboardState("power");
      for (let i = 0; i < 25; i++) {
        const result = updateLeaderboard(state, `role${i}`, `玩家${i}`, 1000 - i * 10);
        state = result.state;
      }
      const query = queryLeaderboard(state, "role0", 1, 10);
      expect(query.entries.length).toBe(10);
      expect(query.total).toBe(25);
      expect(query.myRank).toBe(1);
    });

    it("should return 0 rank for unknown role", () => {
      const state = createLeaderboardState("power");
      const query = queryLeaderboard(state, "unknown", 1, 10);
      expect(query.myRank).toBe(0);
    });
  });

  describe("getTopN", () => {
    it("should return top N entries", () => {
      let state = createLeaderboardState("power");
      for (let i = 0; i < 10; i++) {
        const result = updateLeaderboard(state, `role${i}`, `玩家${i}`, 1000 - i * 10);
        state = result.state;
      }
      const top = getTopN(state, 3);
      expect(top.length).toBe(3);
      expect(top[0].rank).toBe(1);
    });
  });

  describe("getLeaderboardRewards", () => {
    it("should return rewards for rank 1 power", () => {
      const rewards = getLeaderboardRewards("power", 1);
      expect(rewards.length).toBeGreaterThan(0);
    });

    it("should return empty for rank > 10", () => {
      expect(getLeaderboardRewards("power", 11)).toEqual([]);
    });
  });

  describe("FakeLeaderboardCloudFunction", () => {
    const meta = {
      requestId: "leaderboard-update-001",
      roleId: "role_leaderboard_001",
      configVersion: "2026.05.03.001",
      timestamp: 1777800000000,
      nonce: "leaderboard",
    };

    it("rejects updates for a different role", () => {
      const leaderboard = new FakeLeaderboardCloudFunction();

      expect(
        leaderboard.update({
          meta,
          type: "power",
          roleId: "another_role",
          roleName: "other",
          value: 100,
        }),
      ).toMatchObject({ ok: false, errorCode: "ERR_ROLE_MISMATCH" });
    });

    it("rejects invalid leaderboard values", () => {
      const leaderboard = new FakeLeaderboardCloudFunction();

      expect(
        leaderboard.update({
          meta,
          type: "power",
          roleId: meta.roleId,
          roleName: "player",
          value: -1,
        }),
      ).toMatchObject({ ok: false, errorCode: "ERR_INVALID_LEADERBOARD_VALUE" });
    });

    it("caps query page size", () => {
      const leaderboard = new FakeLeaderboardCloudFunction();
      expect(
        leaderboard.update({
          meta,
          type: "power",
          roleId: meta.roleId,
          roleName: "player",
          value: 100,
        }).ok,
      ).toBe(true);

      const result = leaderboard.query({ meta, type: "power", page: 0, pageSize: 1000 });

      expect(result.ok).toBe(true);
      expect(result.data?.page).toBe(1);
      expect(result.data?.entries.length).toBeLessThanOrEqual(100);
    });
  });
});
