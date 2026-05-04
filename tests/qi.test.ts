import { describe, expect, it } from "vitest";
import {
  createQiState,
  getSkillQiCost,
  canAffordQi,
  consumeQi,
  regenQi,
  getQiPercentage
} from "../shared/domain/qi.js";

describe("shared/domain qi", () => {
  describe("createQiState", () => {
    it("starts at max qi", () => {
      const state = createQiState(150, 2);
      expect(state.currentQi).toBe(150);
      expect(state.maxQi).toBe(150);
      expect(state.qiRegenPerSec).toBe(2);
    });
  });

  describe("getSkillQiCost", () => {
    it("returns base cost at level 1", () => {
      const cost = getSkillQiCost("sword_duanyue", 1);
      expect(cost).toBe(15);
    });

    it("scales with skill level", () => {
      const cost1 = getSkillQiCost("sword_duanyue", 1);
      const cost5 = getSkillQiCost("sword_duanyue", 5);
      expect(cost5).toBeGreaterThan(cost1);
    });

    it("ultimate skill has fixed cost", () => {
      const cost = getSkillQiCost("sword_wargod", 1);
      expect(cost).toBe(100);
    });

    it("returns 0 for unknown skill", () => {
      const cost = getSkillQiCost("unknown_skill", 1);
      expect(cost).toBe(0);
    });
  });

  describe("canAffordQi", () => {
    it("returns true when enough qi", () => {
      const state = createQiState(150, 2);
      expect(canAffordQi(state, 50)).toBe(true);
    });

    it("returns false when insufficient qi", () => {
      const state = createQiState(150, 2);
      state.currentQi = 10;
      expect(canAffordQi(state, 50)).toBe(false);
    });

    it("efficiency reduces effective cost", () => {
      const state = createQiState(150, 2);
      state.qiEfficiency = 2.0;
      state.currentQi = 30;
      expect(canAffordQi(state, 50)).toBe(true);
    });
  });

  describe("consumeQi", () => {
    it("reduces current qi", () => {
      const state = createQiState(150, 2);
      const next = consumeQi(state, 30);
      expect(next.currentQi).toBe(120);
    });

    it("refuses when cost exceeds current qi", () => {
      const state = createQiState(150, 2);
      const next = consumeQi(state, 200);
      expect(next.currentQi).toBe(150);
    });

    it("does not consume if insufficient", () => {
      const state = createQiState(150, 2);
      state.currentQi = 10;
      const next = consumeQi(state, 50);
      expect(next.currentQi).toBe(10);
    });
  });

  describe("regenQi", () => {
    it("increases current qi", () => {
      const state = createQiState(150, 2);
      state.currentQi = 50;
      const next = regenQi(state, 10);
      expect(next.currentQi).toBe(70);
    });

    it("does not exceed max qi", () => {
      const state = createQiState(150, 2);
      state.currentQi = 140;
      const next = regenQi(state, 30);
      expect(next.currentQi).toBe(150);
    });

    it("includes regen bonus", () => {
      const state = createQiState(150, 2);
      state.currentQi = 50;
      state.qiRegenBonus = 3;
      const next = regenQi(state, 10);
      expect(next.currentQi).toBe(100);
    });
  });

  describe("getQiPercentage", () => {
    it("returns 1.0 at full qi", () => {
      const state = createQiState(150, 2);
      expect(getQiPercentage(state)).toBe(1.0);
    });

    it("returns 0.5 at half qi", () => {
      const state = createQiState(150, 2);
      state.currentQi = 75;
      expect(getQiPercentage(state)).toBe(0.5);
    });

    it("returns 0 when max qi is 0", () => {
      const state = createQiState(0, 2);
      expect(getQiPercentage(state)).toBe(0);
    });
  });
});
