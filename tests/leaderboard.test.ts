import { describe, it, expect } from "vitest";
import {
  createLeaderboardState,
  updateLeaderboard,
  queryLeaderboard,
  getTopN,
  getLeaderboardRewards
} from "../shared/domain/leaderboard.js";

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
      let state = createLeaderboardState("power");
      let result = updateLeaderboard(state, "role1", "玩家1", 1000);
      result = updateLeaderboard(result.state, "role2", "玩家2", 2000);
      result = updateLeaderboard(result.state, "role3", "玩家3", 500);
      expect(result.state.entries[0].roleId).toBe("role2");
      expect(result.state.entries[0].rank).toBe(1);
      expect(result.state.entries[1].roleId).toBe("role1");
      expect(result.state.entries[2].roleId).toBe("role3");
    });

    it("should update existing entry", () => {
      let state = createLeaderboardState("power");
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
});
