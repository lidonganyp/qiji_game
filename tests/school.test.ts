import { describe, expect, it } from "vitest";
import {
  createSchoolState,
  getSchoolDef,
  calcSchoolCounts,
  getActiveBonuses,
} from "../shared/domain/school.js";
import type { EquipmentSchool } from "../shared/types/school.types.js";

describe("shared/domain school", () => {
  describe("createSchoolState", () => {
    it("starts with empty schools", () => {
      const state = createSchoolState();
      expect(state.equippedSchools).toEqual({});
      expect(state.activeBonuses).toHaveLength(0);
    });
  });

  describe("getSchoolDef", () => {
    it("returns definition for valid school", () => {
      const def = getSchoolDef("berserker");
      expect(def).toBeDefined();
      expect(def!.name).toBe("狂战士");
    });

    it("returns undefined for invalid school", () => {
      const def = getSchoolDef("invalid" as EquipmentSchool);
      expect(def).toBeUndefined();
    });
  });

  describe("calcSchoolCounts", () => {
    it("counts schools across equipment", () => {
      const counts = calcSchoolCounts([
        { equipmentId: "eq1", schools: ["berserker", "berserker"] },
        { equipmentId: "eq2", schools: ["berserker", "guardian"] },
      ]);

      expect(counts.berserker).toBe(3);
      expect(counts.guardian).toBe(1);
    });

    it("returns empty for no equipment", () => {
      const counts = calcSchoolCounts([]);
      expect(Object.keys(counts)).toHaveLength(0);
    });
  });

  describe("getActiveBonuses", () => {
    it("returns 2-set bonus at 2 pieces", () => {
      const bonuses = getActiveBonuses({ berserker: 2 });
      expect(bonuses).toHaveLength(1);
      expect(bonuses[0].effects.damageMultiplier).toBe(0.08);
    });

    it("returns 2-set and 4-set at 4 pieces", () => {
      const bonuses = getActiveBonuses({ berserker: 4 });
      expect(bonuses).toHaveLength(2);
    });

    it("returns all three at 6+ pieces", () => {
      const bonuses = getActiveBonuses({ berserker: 6 });
      expect(bonuses).toHaveLength(3);
    });

    it("returns nothing below 2 pieces", () => {
      const bonuses = getActiveBonuses({ berserker: 1 });
      expect(bonuses).toHaveLength(0);
    });

    it("handles multiple schools", () => {
      const bonuses = getActiveBonuses({ berserker: 2, guardian: 4 });
      expect(bonuses.length).toBeGreaterThanOrEqual(3);
    });
  });
});
