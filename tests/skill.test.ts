import { describe, expect, it } from "vitest";
import {
  createSkillState,
  unlockSkill,
  canUpgradeSkill,
  getUpgradeCost,
  getSkillEffect,
  checkTrigger,
  castSkill,
  cleanupExpiredBuffs,
  getActiveBuffEffects,
} from "../shared/domain/skill.js";
import type { SkillConfig, SkillCastContext } from "../shared/types/skill.types.js";

const mockSkill: SkillConfig = {
  skillId: "sword_duanyue",
  classId: "sword_master",
  skillType: "basic_trigger",
  effectType: "direct_damage",
  name: "断月斩",
  descriptionKey: "skill.sword_duanyue",
  unlockCondition: "initial",
  unlockValue: 0,
  triggerCondition: { type: "combo_threshold", value: 10 },
  baseEffect: { damageMultiplier: 1.5 },
  perLevelGrowth: { damageMultiplier: 0.12 },
  maxLevel: 20,
  cooldownSec: 5,
};

const mockSurvivalSkill: SkillConfig = {
  skillId: "mage_iceshield",
  classId: "mage",
  skillType: "active",
  effectType: "survival",
  name: "冰盾",
  descriptionKey: "skill.mage_iceshield",
  unlockCondition: "level",
  unlockValue: 15,
  triggerCondition: { type: "hp_threshold", value: 35 },
  baseEffect: { shieldMultiplier: 2.0, durationSec: 10 },
  perLevelGrowth: { shieldMultiplier: 0.15 },
  maxLevel: 15,
  cooldownSec: 30,
};

const mockUltimateSkill: SkillConfig = {
  skillId: "sword_wargod",
  classId: "sword_master",
  skillType: "ultimate",
  effectType: "direct_damage",
  name: "战神降临",
  descriptionKey: "skill.sword_wargod",
  unlockCondition: "rebirth",
  unlockValue: 1,
  triggerCondition: { type: "manual" },
  baseEffect: { damageMultiplier: 5.0 },
  perLevelGrowth: {},
  maxLevel: 1,
  cooldownSec: 120,
};

const baseContext: SkillCastContext = {
  comboCount: 0,
  bossHpPercent: 100,
  playerHpPercent: 100,
  playerQiPercent: 100,
  isDungeon: false,
};

describe("shared/domain skill", () => {
  describe("createSkillState", () => {
    it("returns empty state", () => {
      const state = createSkillState();
      expect(state.skills).toHaveLength(0);
      expect(state.activeBuffs).toHaveLength(0);
      expect(state.cooldowns).toEqual({});
    });
  });

  describe("unlockSkill", () => {
    it("adds skill at level 1", () => {
      const state = createSkillState();
      const now = Date.now();
      const next = unlockSkill(state, mockSkill, now);

      expect(next.skills).toHaveLength(1);
      expect(next.skills[0].skillId).toBe("sword_duanyue");
      expect(next.skills[0].level).toBe(1);
      expect(next.skills[0].unlockedAt).toBe(now);
    });

    it("does not duplicate already unlocked skill", () => {
      const state = createSkillState();
      const now = Date.now();
      const first = unlockSkill(state, mockSkill, now);
      const second = unlockSkill(first, mockSkill, now + 1000);

      expect(second.skills).toHaveLength(1);
    });
  });

  describe("canUpgradeSkill", () => {
    it("returns true when below max level", () => {
      const state = createSkillState();
      const unlocked = unlockSkill(state, mockSkill, Date.now());
      expect(canUpgradeSkill(unlocked, mockSkill)).toBe(true);
    });

    it("returns false when at max level", () => {
      const state = createSkillState();
      const unlocked = unlockSkill(state, mockUltimateSkill, Date.now());
      expect(canUpgradeSkill(unlocked, mockUltimateSkill)).toBe(false);
    });

    it("returns false when skill not unlocked", () => {
      const state = createSkillState();
      expect(canUpgradeSkill(state, mockSkill)).toBe(false);
    });
  });

  describe("getUpgradeCost", () => {
    it("returns cost for basic trigger skill", () => {
      const cost = getUpgradeCost(mockSkill, 1);
      expect(cost.xiwei).toBe(200);
      expect(cost.tongbi).toBe(100);
    });

    it("ultimate skill costs zero", () => {
      const cost = getUpgradeCost(mockUltimateSkill, 1);
      expect(cost.xiwei).toBe(0);
      expect(cost.tongbi).toBe(0);
    });

    it("cost scales with level", () => {
      const cost1 = getUpgradeCost(mockSkill, 1);
      const cost5 = getUpgradeCost(mockSkill, 5);
      expect(cost5.xiwei).toBeGreaterThan(cost1.xiwei);
    });
  });

  describe("getSkillEffect", () => {
    it("returns base effect at level 1", () => {
      const effect = getSkillEffect(mockSkill, 1);
      expect(effect.damageMultiplier).toBe(1.5);
    });

    it("scales with level", () => {
      const effect = getSkillEffect(mockSkill, 10);
      expect(effect.damageMultiplier).toBeCloseTo(1.5 + 0.12 * 9, 5);
    });

    it("ultimate skill has no growth", () => {
      const effect = getSkillEffect(mockUltimateSkill, 1);
      expect(effect.damageMultiplier).toBe(5.0);
    });
  });

  describe("checkTrigger", () => {
    it("combo threshold triggers when met", () => {
      const state = createSkillState();
      expect(checkTrigger(mockSkill, { ...baseContext, comboCount: 15 }, state, Date.now())).toBe(
        true,
      );
    });

    it("combo threshold does not trigger when below", () => {
      const state = createSkillState();
      expect(checkTrigger(mockSkill, { ...baseContext, comboCount: 5 }, state, Date.now())).toBe(
        false,
      );
    });

    it("hp threshold triggers when low", () => {
      const state = createSkillState();
      expect(
        checkTrigger(mockSurvivalSkill, { ...baseContext, playerHpPercent: 20 }, state, Date.now()),
      ).toBe(true);
    });

    it("manual always triggers", () => {
      const state = createSkillState();
      expect(checkTrigger(mockUltimateSkill, baseContext, state, Date.now())).toBe(true);
    });

    it("respects cooldown", () => {
      const state = unlockSkill(createSkillState(), mockSkill, Date.now());
      const now = Date.now();
      const afterCast = castSkill(mockSkill, state, baseContext, now);
      expect(
        checkTrigger(mockSkill, { ...baseContext, comboCount: 15 }, afterCast.state, now + 1000),
      ).toBe(false);
    });

    it("triggers after cooldown expires", () => {
      const state = unlockSkill(createSkillState(), mockSkill, Date.now());
      const now = Date.now();
      const afterCast = castSkill(mockSkill, state, baseContext, now);
      expect(
        checkTrigger(mockSkill, { ...baseContext, comboCount: 15 }, afterCast.state, now + 6000),
      ).toBe(true);
    });
  });

  describe("castSkill", () => {
    it("produces direct damage effect", () => {
      const state = createSkillState();
      const unlocked = unlockSkill(state, mockSkill, Date.now());
      const result = castSkill(mockSkill, unlocked, { ...baseContext, comboCount: 15 }, Date.now());

      expect(result.effects).toHaveLength(1);
      expect(result.effects[0].type).toBe("direct_damage");
      expect(result.state.cooldowns["sword_duanyue"]).toBeGreaterThan(Date.now());
    });

    it("survival skill adds buff", () => {
      const state = createSkillState();
      const unlocked = unlockSkill(state, mockSurvivalSkill, Date.now());
      const result = castSkill(
        mockSurvivalSkill,
        unlocked,
        { ...baseContext, playerHpPercent: 20 },
        Date.now(),
      );

      expect(result.state.activeBuffs).toHaveLength(1);
      expect(result.state.activeBuffs[0].skillId).toBe("mage_iceshield");
    });
  });

  describe("cleanupExpiredBuffs", () => {
    it("removes expired buffs", () => {
      const state = createSkillState();
      const unlocked = unlockSkill(state, mockSurvivalSkill, Date.now());
      const now = Date.now();
      const result = castSkill(
        mockSurvivalSkill,
        unlocked,
        { ...baseContext, playerHpPercent: 20 },
        now,
      );

      expect(result.state.activeBuffs).toHaveLength(1);

      const cleaned = cleanupExpiredBuffs(result.state, now + 20000);
      expect(cleaned.activeBuffs).toHaveLength(0);
    });

    it("keeps active buffs", () => {
      const state = createSkillState();
      const unlocked = unlockSkill(state, mockSurvivalSkill, Date.now());
      const now = Date.now();
      const result = castSkill(
        mockSurvivalSkill,
        unlocked,
        { ...baseContext, playerHpPercent: 20 },
        now,
      );

      const cleaned = cleanupExpiredBuffs(result.state, now + 1000);
      expect(cleaned.activeBuffs).toHaveLength(1);
    });
  });

  describe("getActiveBuffEffects", () => {
    it("merges buff effects", () => {
      const state = createSkillState();
      const unlocked = unlockSkill(state, mockSurvivalSkill, Date.now());
      const now = Date.now();
      const result = castSkill(
        mockSurvivalSkill,
        unlocked,
        { ...baseContext, playerHpPercent: 20 },
        now,
      );

      const effects = getActiveBuffEffects(result.state, now + 1000);
      expect(effects.shieldMultiplier).toBeGreaterThan(0);
    });

    it("returns empty when no buffs", () => {
      const state = createSkillState();
      const effects = getActiveBuffEffects(state, Date.now());
      expect(Object.keys(effects)).toHaveLength(0);
    });
  });
});
