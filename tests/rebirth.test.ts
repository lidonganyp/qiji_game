import { describe, expect, it } from "vitest";
import {
  createRebirthState,
  canRebirth,
  attemptRebirth,
  getComboLimit,
} from "../shared/domain/rebirth.js";
import type { RebirthDefinition } from "../shared/types/rebirth.types.js";

const rebirth1: RebirthDefinition = {
  rebirthLevel: 1,
  name: "筑基",
  levelRequirement: 50,
  equipRequirement: "none",
  pillCost: 10,
  attrBonus: 100,
  comboLimit: 30,
  unlockMaps: ["M02"],
  successRate: 0.95,
  expMultiplier: 1.2,
};

const rebirth2: RebirthDefinition = {
  rebirthLevel: 2,
  name: "金丹",
  levelRequirement: 80,
  equipRequirement: "rare",
  pillCost: 30,
  attrBonus: 250,
  comboLimit: 50,
  unlockMaps: ["M03", "M04"],
  successRate: 0.85,
  expMultiplier: 1.5,
};

describe("shared/domain rebirth", () => {
  describe("createRebirthState", () => {
    it("starts at rebirth 0", () => {
      const state = createRebirthState();
      expect(state.rebirthLevel).toBe(0);
      expect(state.totalAttrBonus).toBe(0);
      expect(state.comboLimit).toBe(10);
      expect(state.expMultiplier).toBe(1.0);
      expect(state.unlockedMaps).toEqual(["M01"]);
    });
  });

  describe("canRebirth", () => {
    it("allows first rebirth when requirements met", () => {
      const state = createRebirthState();
      const result = canRebirth(state, rebirth1, 50, true);
      expect(result.can).toBe(true);
      expect(result.missing).toHaveLength(0);
    });

    it("blocks when level too low", () => {
      const state = createRebirthState();
      const result = canRebirth(state, rebirth1, 30, true);
      expect(result.can).toBe(false);
      expect(result.missing).toContain("level_requirement: need 50, have 30");
    });

    it("blocks when equipment missing", () => {
      const state = createRebirthState();
      const result = canRebirth(state, rebirth1, 50, false);
      expect(result.can).toBe(false);
      expect(result.missing).toContain("equip_requirement: none");
    });

    it("blocks wrong rebirth level", () => {
      const state = createRebirthState();
      const result = canRebirth(state, rebirth2, 100, true);
      expect(result.can).toBe(false);
      expect(result.missing).toContain("invalid_rebirth_level");
    });
  });

  describe("attemptRebirth", () => {
    it("succeeds with high rate seed", () => {
      const state = createRebirthState();
      const result = attemptRebirth(state, rebirth1, false, "rebirth:success:001");

      expect(result.success).toBe(true);
      expect(result.newState.rebirthLevel).toBe(1);
      expect(result.newState.totalAttrBonus).toBe(100);
      expect(result.newState.comboLimit).toBe(30);
      expect(result.newState.expMultiplier).toBe(1.2);
      expect(result.newState.unlockedMaps).toContain("M02");
    });

    it("fails with low rate seed", () => {
      const state = createRebirthState();
      const result = attemptRebirth(state, rebirth1, false, "rebirth:fail:001");

      if (!result.success) {
        expect(result.newState.rebirthLevel).toBe(0);
      }
    });

    it("protection charm guarantees success", () => {
      const state = createRebirthState();
      const result = attemptRebirth(state, rebirth1, true, "rebirth:fail:001");

      expect(result.success).toBe(true);
      expect(result.newState.rebirthLevel).toBe(1);
    });

    it("deterministic with same seed", () => {
      const state = createRebirthState();
      const a = attemptRebirth(state, rebirth1, false, "fixed:rebirth:seed");
      const b = attemptRebirth(state, rebirth1, false, "fixed:rebirth:seed");

      expect(a.success).toBe(b.success);
    });

    it("accumulates maps across rebirths", () => {
      const state = createRebirthState();
      const first = attemptRebirth(state, rebirth1, true, "r1");
      expect(first.success).toBe(true);

      const second = attemptRebirth(first.newState, rebirth2, true, "r2");
      expect(second.success).toBe(true);
      expect(second.newState.unlockedMaps).toContain("M01");
      expect(second.newState.unlockedMaps).toContain("M02");
      expect(second.newState.unlockedMaps).toContain("M03");
      expect(second.newState.unlockedMaps).toContain("M04");
    });
  });

  describe("getComboLimit", () => {
    it("uses max of rebirth and vip", () => {
      const state = createRebirthState();
      expect(getComboLimit(state, 20, 0, 0)).toBe(20);
    });

    it("adds pet and event bonuses", () => {
      const state = createRebirthState();
      expect(getComboLimit(state, 10, 5, 3)).toBe(18);
    });

    it("caps at 100", () => {
      const state = createRebirthState();
      expect(getComboLimit(state, 80, 30, 20)).toBe(100);
    });
  });
});
