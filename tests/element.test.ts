import { describe, expect, it } from "vitest";
import {
  createElementState,
  getElementDef,
  calcElementDamage,
  addElementExp,
  getExpForNextLevel,
} from "../shared/domain/element.js";
import { getElementWeaknessMultiplier } from "../shared/domain/combat.js";
import type { ElementType } from "../shared/types/element.types.js";

describe("shared/domain element", () => {
  describe("createElementState", () => {
    it("starts with fire active", () => {
      const state = createElementState();
      expect(state.activeElement).toBe("fire");
    });

    it("all elements start at level 1", () => {
      const state = createElementState();
      const elements: ElementType[] = [
        "fire",
        "ice",
        "thunder",
        "wind",
        "dark",
        "light",
        "poison",
        "blood",
      ];
      for (const el of elements) {
        expect(state.elementLevel[el]).toBe(1);
      }
    });

    it("all elements start at 0 exp", () => {
      const state = createElementState();
      const elements: ElementType[] = [
        "fire",
        "ice",
        "thunder",
        "wind",
        "dark",
        "light",
        "poison",
        "blood",
      ];
      for (const el of elements) {
        expect(state.elementExp[el]).toBe(0);
      }
    });
  });

  describe("getElementDef", () => {
    it("returns definition for known element", () => {
      const def = getElementDef("fire");
      expect(def.elementType).toBe("fire");
      expect(def.name).toBe("火");
    });

    it("returns fire as default for unknown element", () => {
      const def = getElementDef("none" as ElementType);
      expect(def.elementType).toBe("fire");
    });
  });

  describe("getElementWeaknessMultiplier", () => {
    it("returns >1.0 for strong matchup", () => {
      const mult = getElementWeaknessMultiplier("fire", "ice");
      expect(mult).toBeGreaterThan(1.0);
    });

    it("returns <1.0 for weak matchup", () => {
      const mult = getElementWeaknessMultiplier("fire", "wind");
      expect(mult).toBeLessThan(1.0);
    });

    it("returns 1.0 for neutral matchup", () => {
      const mult = getElementWeaknessMultiplier("fire", "fire");
      expect(mult).toBe(1.0);
    });

    it("returns 1.0 for none element", () => {
      const mult = getElementWeaknessMultiplier("fire", "none");
      expect(mult).toBe(1.0);
    });
  });

  describe("calcElementDamage", () => {
    it("fire is strong against ice", () => {
      const result = calcElementDamage({
        attackerElement: "fire",
        defenderElement: "ice",
        baseDamage: 100,
        elementLevel: 1,
      });
      expect(result.isStrong).toBe(true);
      expect(result.multiplier).toBe(1.5);
    });

    it("fire is weak against thunder", () => {
      const result = calcElementDamage({
        attackerElement: "fire",
        defenderElement: "thunder",
        baseDamage: 100,
        elementLevel: 1,
      });
      expect(result.isWeak).toBe(true);
      expect(result.multiplier).toBe(0.5);
    });

    it("same element is neutral", () => {
      const result = calcElementDamage({
        attackerElement: "fire",
        defenderElement: "fire",
        baseDamage: 100,
        elementLevel: 1,
      });
      expect(result.isStrong).toBe(false);
      expect(result.isWeak).toBe(false);
      expect(result.multiplier).toBe(1.0);
    });

    it("level bonus increases multiplier", () => {
      const lv1 = calcElementDamage({
        attackerElement: "fire",
        defenderElement: "fire",
        baseDamage: 100,
        elementLevel: 1,
      });
      const lv10 = calcElementDamage({
        attackerElement: "fire",
        defenderElement: "fire",
        baseDamage: 100,
        elementLevel: 10,
      });
      expect(lv10.multiplier).toBeGreaterThan(lv1.multiplier);
    });
  });

  describe("addElementExp", () => {
    it("adds exp to element", () => {
      const state = createElementState();
      const next = addElementExp(state, "fire", 50);
      expect(next.elementExp.fire).toBe(50);
    });

    it("levels up when exp threshold reached", () => {
      const state = createElementState();
      const next = addElementExp(state, "fire", 200);
      expect(next.elementLevel.fire).toBeGreaterThanOrEqual(2);
    });
  });

  describe("getExpForNextLevel", () => {
    it("returns 100 for level 1", () => {
      expect(getExpForNextLevel(1)).toBe(100);
    });

    it("increases with level", () => {
      expect(getExpForNextLevel(5)).toBeGreaterThan(getExpForNextLevel(1));
    });
  });
});
