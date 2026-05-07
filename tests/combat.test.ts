import { describe, expect, it } from "vitest";
import {
  createDefaultCombatUnit,
  resolveCombat,
  calculateCombatPower,
  applyElementDamage,
  getElementWeaknessMultiplier,
} from "../shared/domain/combat.js";

describe("shared/domain combat", () => {
  describe("resolveCombat", () => {
    it("player wins against weaker monster", () => {
      const result = resolveCombat({
        player: createDefaultCombatUnit({ hp: 200, maxHp: 200, atk: 30 }),
        monster: createDefaultCombatUnit({ hp: 50, maxHp: 50, atk: 5, def: 2 }),
        seed: "test:combat:001",
        maxTurns: 100,
        playerAttackInterval: 1,
        monsterAttackInterval: 2,
      });

      expect(result.winner).toBe("player");
      expect(result.playerHpRemaining).toBeGreaterThan(0);
      expect(result.monsterHpRemaining).toBe(0);
      expect(result.turns).toBeGreaterThan(0);
    });

    it("monster wins against weaker player", () => {
      const result = resolveCombat({
        player: createDefaultCombatUnit({ hp: 30, maxHp: 30, atk: 5, def: 1 }),
        monster: createDefaultCombatUnit({ hp: 200, maxHp: 200, atk: 40 }),
        seed: "test:combat:002",
        maxTurns: 100,
        playerAttackInterval: 1,
        monsterAttackInterval: 1,
      });

      expect(result.winner).toBe("monster");
      expect(result.playerHpRemaining).toBe(0);
    });

    it("tracks damage dealt and taken", () => {
      const result = resolveCombat({
        player: createDefaultCombatUnit({ hp: 200, maxHp: 200, atk: 25, def: 10 }),
        monster: createDefaultCombatUnit({ hp: 100, maxHp: 100, atk: 15, def: 5 }),
        seed: "test:combat:003",
        maxTurns: 100,
        playerAttackInterval: 1,
        monsterAttackInterval: 2,
      });

      expect(result.totalDamageDealt).toBeGreaterThan(0);
      expect(result.totalDamageTaken).toBeGreaterThanOrEqual(0);
      expect(result.events.length).toBeGreaterThan(0);
    });

    it("deterministic with same seed", () => {
      const a = resolveCombat({
        player: createDefaultCombatUnit(),
        monster: createDefaultCombatUnit(),
        seed: "fixed:seed",
        maxTurns: 50,
        playerAttackInterval: 1,
        monsterAttackInterval: 2,
      });

      const b = resolveCombat({
        player: createDefaultCombatUnit(),
        monster: createDefaultCombatUnit(),
        seed: "fixed:seed",
        maxTurns: 50,
        playerAttackInterval: 1,
        monsterAttackInterval: 2,
      });

      expect(a.winner).toBe(b.winner);
      expect(a.totalDamageDealt).toBe(b.totalDamageDealt);
      expect(a.turns).toBe(b.turns);
    });

    it("crits increase damage", () => {
      const result = resolveCombat({
        player: createDefaultCombatUnit({
          hp: 500,
          maxHp: 500,
          atk: 20,
          critRate: 1.0,
          critDmg: 2.0,
        }),
        monster: createDefaultCombatUnit({ hp: 200, maxHp: 200, def: 0 }),
        seed: "test:combat:crit",
        maxTurns: 50,
        playerAttackInterval: 1,
        monsterAttackInterval: 99,
      });

      expect(result.critCount).toBeGreaterThan(0);
    });

    it("leech heals player on crit", () => {
      const result = resolveCombat({
        player: createDefaultCombatUnit({
          hp: 500,
          maxHp: 500,
          atk: 20,
          critRate: 1.0,
          critDmg: 1.5,
          leechRate: 0.5,
        }),
        monster: createDefaultCombatUnit({ hp: 200, maxHp: 200, def: 0, atk: 10 }),
        seed: "test:combat:leech",
        maxTurns: 50,
        playerAttackInterval: 1,
        monsterAttackInterval: 2,
      });

      expect(result.leechAmount).toBeGreaterThan(0);
    });
  });

  describe("calculateCombatPower", () => {
    it("returns positive value for default unit", () => {
      const power = calculateCombatPower(createDefaultCombatUnit());
      expect(power).toBeGreaterThan(0);
    });

    it("higher atk yields higher power", () => {
      const low = calculateCombatPower(createDefaultCombatUnit({ atk: 10 }));
      const high = calculateCombatPower(createDefaultCombatUnit({ atk: 100 }));
      expect(high).toBeGreaterThan(low);
    });

    it("higher hp yields higher power", () => {
      const low = calculateCombatPower(createDefaultCombatUnit({ hp: 100, maxHp: 100 }));
      const high = calculateCombatPower(createDefaultCombatUnit({ hp: 1000, maxHp: 1000 }));
      expect(high).toBeGreaterThan(low);
    });
  });

  describe("applyElementDamage", () => {
    it("no resist means full damage", () => {
      const dmg = applyElementDamage(100, "fire", {});
      expect(dmg).toBe(100);
    });

    it("positive resist reduces damage", () => {
      const dmg = applyElementDamage(100, "fire", { fire: 0.3 });
      expect(dmg).toBeLessThan(100);
    });

    it("negative resist increases damage", () => {
      const dmg = applyElementDamage(100, "fire", { fire: -0.3 });
      expect(dmg).toBeGreaterThan(100);
    });

    it("resist capped at -0.5 to 0.75", () => {
      const low = applyElementDamage(100, "fire", { fire: -1.0 });
      const high = applyElementDamage(100, "fire", { fire: 1.0 });
      expect(low).toBe(150);
      expect(high).toBe(25);
    });
  });

  describe("getElementWeaknessMultiplier", () => {
    it("fire strong against ice", () => {
      expect(getElementWeaknessMultiplier("fire", "ice")).toBe(1.5);
    });

    it("fire weak against thunder", () => {
      expect(getElementWeaknessMultiplier("fire", "thunder")).toBe(1.0);
    });

    it("same element is neutral", () => {
      expect(getElementWeaknessMultiplier("fire", "fire")).toBe(1.0);
    });

    it("none element is always neutral", () => {
      expect(getElementWeaknessMultiplier("none", "fire")).toBe(1.0);
      expect(getElementWeaknessMultiplier("fire", "none")).toBe(1.0);
    });

    it("unknown elements are neutral", () => {
      expect(getElementWeaknessMultiplier("unknown", "fire")).toBe(1.0);
    });
  });
});
