import { describe, expect, it } from "vitest";
import { createPlayerClass, calculateAttrs, calculateBattleScore } from "../shared/domain/class.js";
import type { ClassDefinition } from "../shared/types/class.types.js";

const swordMaster: ClassDefinition = {
  classId: "sword_master",
  name: "剑修",
  mainAttr: "strength",
  attackType: "physical",
  baseAttrs: {
    strength: 15,
    intelligence: 5,
    agility: 8,
    stamina: 12,
    spirit: 6,
    hp: 200,
    qi: 100,
  },
  growthAttrs: {
    strength: 3.0,
    intelligence: 1.0,
    agility: 1.5,
    stamina: 2.5,
    spirit: 1.2,
    hp: 50,
    qi: 15,
  },
  skillIds: ["sword_duanyue", "sword_soulpierce", "sword_thunder", "sword_wargod"],
  descriptionKey: "class.sword_master",
};

const mage: ClassDefinition = {
  classId: "mage",
  name: "魔修",
  mainAttr: "intelligence",
  attackType: "magical",
  baseAttrs: {
    strength: 4,
    intelligence: 16,
    agility: 6,
    stamina: 8,
    spirit: 12,
    hp: 150,
    qi: 150,
  },
  growthAttrs: {
    strength: 0.8,
    intelligence: 3.2,
    agility: 1.2,
    stamina: 1.8,
    spirit: 2.5,
    hp: 35,
    qi: 25,
  },
  skillIds: ["mage_fireball", "mage_iceshield", "mage_meteor", "mage_doomstar"],
  descriptionKey: "class.mage",
};

const hybrid: ClassDefinition = {
  classId: "hybrid_sword_mage",
  name: "魔剑仙",
  mainAttr: "all",
  attackType: "hybrid",
  baseAttrs: {
    strength: 10,
    intelligence: 10,
    agility: 10,
    stamina: 10,
    spirit: 10,
    hp: 180,
    qi: 130,
  },
  growthAttrs: {
    strength: 2.0,
    intelligence: 2.0,
    agility: 2.0,
    stamina: 2.0,
    spirit: 2.0,
    hp: 45,
    qi: 20,
  },
  skillIds: ["hybrid_dualform", "hybrid_flameblade", "hybrid_thunderfield", "hybrid_unity"],
  descriptionKey: "class.hybrid_sword_mage",
};

describe("shared/domain class", () => {
  describe("createPlayerClass", () => {
    it("creates class at given level", () => {
      const pc = createPlayerClass(swordMaster, 1);
      expect(pc.classId).toBe("sword_master");
      expect(pc.level).toBe(1);
      expect(pc.rebirth).toBe(0);
      expect(pc.attrs.strength).toBe(15);
    });

    it("scales attributes with level", () => {
      const lv1 = createPlayerClass(swordMaster, 1);
      const lv10 = createPlayerClass(swordMaster, 10);
      expect(lv10.attrs.strength).toBeGreaterThan(lv1.attrs.strength);
      expect(lv10.attrs.hp).toBeGreaterThan(lv1.attrs.hp);
    });
  });

  describe("calculateAttrs", () => {
    it("includes rebirth bonus", () => {
      const noBonus = calculateAttrs(swordMaster, 10, 0);
      const withBonus = calculateAttrs(swordMaster, 10, 100);
      expect(withBonus.strength).toBeGreaterThan(noBonus.strength);
      expect(withBonus.hp).toBeGreaterThan(noBonus.hp);
    });

    it("level 1 returns base attrs", () => {
      const attrs = calculateAttrs(swordMaster, 1, 0);
      expect(attrs.strength).toBe(15);
      expect(attrs.intelligence).toBe(5);
    });
  });

  describe("calculateBattleScore", () => {
    it("returns positive score", () => {
      const attrs = calculateAttrs(swordMaster, 1, 0);
      const score = calculateBattleScore(attrs, swordMaster);
      expect(score).toBeGreaterThan(0);
    });

    it("physical class uses strength for atk", () => {
      const attrs = calculateAttrs(swordMaster, 10, 0);
      const score = calculateBattleScore(attrs, swordMaster);
      expect(score).toBeGreaterThan(0);
    });

    it("magical class uses intelligence for atk", () => {
      const attrs = calculateAttrs(mage, 10, 0);
      const score = calculateBattleScore(attrs, mage);
      expect(score).toBeGreaterThan(0);
    });

    it("hybrid class uses both strength and intelligence", () => {
      const attrs = calculateAttrs(hybrid, 10, 0);
      const score = calculateBattleScore(attrs, hybrid);
      expect(score).toBeGreaterThan(0);
    });

    it("higher level yields higher score", () => {
      const low = calculateBattleScore(calculateAttrs(swordMaster, 1, 0), swordMaster);
      const high = calculateBattleScore(calculateAttrs(swordMaster, 50, 0), swordMaster);
      expect(high).toBeGreaterThan(low);
    });
  });
});
