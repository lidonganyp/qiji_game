import { describe, it, expect } from "vitest";
import {
  createWingState,
  getWingDefinition,
  getWingsForClass,
  getUpgradeRule,
  attemptWingUpgrade,
  equipWing,
  unequipWing,
  getActiveWingBonuses,
  WING_DEFINITIONS
} from "../shared/domain/wing.js";
import { FakeWingCloudFunction } from "../server/cloudfunctions/wing/index.js";

describe("Wing Domain", () => {
  describe("createWingState", () => {
    it("should create default wing state", () => {
      const state = createWingState();
      expect(state.wingId).toBeNull();
      expect(state.stage).toBe(1);
      expect(state.blessValue).toBe(0);
      expect(state.equipped).toBe(false);
    });
  });

  describe("getWingDefinition", () => {
    it("should return wing definition by id", () => {
      const def = getWingDefinition("wing_sword_1");
      expect(def).toBeDefined();
      expect(def!.name).toBe("玄铁之翼");
      expect(def!.stage).toBe(1);
    });

    it("should return undefined for unknown id", () => {
      expect(getWingDefinition("nonexistent")).toBeUndefined();
    });
  });

  describe("getWingsForClass", () => {
    it("should return wings for sword class", () => {
      const wings = getWingsForClass("sword");
      expect(wings.length).toBe(4);
      expect(wings[0].name).toBe("玄铁之翼");
      expect(wings[3].name).toBe("不灭战翼");
    });

    it("should return wings for mage class", () => {
      const wings = getWingsForClass("mage");
      expect(wings.length).toBe(4);
      expect(wings[0].name).toBe("灵风之翼");
    });
  });

  describe("getUpgradeRule", () => {
    it("should return rule for stage 1 to 2", () => {
      const rule = getUpgradeRule(1);
      expect(rule).toBeDefined();
      expect(rule!.featherCost).toBe(50);
      expect(rule!.successRate).toBe(1.0);
    });

    it("should return rule for stage 3 to 4", () => {
      const rule = getUpgradeRule(3);
      expect(rule).toBeDefined();
      expect(rule!.featherCost).toBe(300);
      expect(rule!.successRate).toBe(0.5);
    });

    it("should return undefined for max stage", () => {
      expect(getUpgradeRule(4)).toBeUndefined();
    });
  });

  describe("attemptWingUpgrade", () => {
    it("should succeed at 100% rate for stage 1 to 2", () => {
      const state = { wingId: "wing_sword_1", stage: 1 as const, blessValue: 0, equipped: true };
      const result = attemptWingUpgrade(state, "wing_sword_1", 50);
      expect(result.success).toBe(true);
      expect(result.newStage).toBe(2);
      expect(result.featherConsumed).toBe(50);
    });

    it("should fail with low seed for stage 3 to 4", () => {
      const state = { wingId: "wing_sword_3", stage: 3 as const, blessValue: 0, equipped: true };
      const result = attemptWingUpgrade(state, "wing_sword_3", 80);
      expect(result.success).toBe(false);
      expect(result.newBlessValue).toBe(20);
    });

    it("should succeed with high seed for stage 3 to 4", () => {
      const state = { wingId: "wing_sword_3", stage: 3 as const, blessValue: 0, equipped: true };
      const result = attemptWingUpgrade(state, "wing_sword_3", 10);
      expect(result.success).toBe(true);
      expect(result.newStage).toBe(4);
    });

    it("should auto-succeed when blessValue >= 100", () => {
      const state = { wingId: "wing_sword_3", stage: 3 as const, blessValue: 100, equipped: true };
      const result = attemptWingUpgrade(state, "wing_sword_3", 80);
      expect(result.success).toBe(true);
      expect(result.newBlessValue).toBe(0);
    });

    it("should fail when wingId mismatch", () => {
      const state = { wingId: "wing_sword_1", stage: 1 as const, blessValue: 0, equipped: true };
      const result = attemptWingUpgrade(state, "wing_mage_1", 50);
      expect(result.success).toBe(false);
      expect(result.featherConsumed).toBe(0);
    });
  });

  describe("equipWing / unequipWing", () => {
    it("should equip a wing", () => {
      const state = createWingState();
      const newState = equipWing(state, "wing_sword_1");
      expect(newState.wingId).toBe("wing_sword_1");
      expect(newState.equipped).toBe(true);
      expect(newState.stage).toBe(1);
    });

    it("should unequip a wing", () => {
      const state = { wingId: "wing_sword_1", stage: 1 as const, blessValue: 0, equipped: true };
      const newState = unequipWing(state);
      expect(newState.equipped).toBe(false);
    });

    it("should not change state for unknown wing", () => {
      const state = createWingState();
      const newState = equipWing(state, "nonexistent");
      expect(newState).toEqual(state);
    });
  });

  describe("getActiveWingBonuses", () => {
    it("should return zeros when no wing equipped", () => {
      const state = createWingState();
      const bonuses = getActiveWingBonuses(state);
      expect(bonuses.damageReduction).toBe(0);
      expect(bonuses.damageBonus).toBe(0);
    });

    it("should return zeros when wing not equipped", () => {
      const state = { wingId: "wing_sword_1", stage: 1 as const, blessValue: 0, equipped: false };
      const bonuses = getActiveWingBonuses(state);
      expect(bonuses.damageReduction).toBe(0);
    });

    it("should return bonuses for equipped wing", () => {
      const state = { wingId: "wing_sword_4", stage: 4 as const, blessValue: 0, equipped: true };
      const bonuses = getActiveWingBonuses(state);
      expect(bonuses.damageReduction).toBe(0.22);
      expect(bonuses.damageBonus).toBe(0.15);
      expect(bonuses.hpBonus).toBe(5000);
    });
  });

  describe("FakeWingCloudFunction", () => {
    it("uses a deterministic server seed for upgrades", () => {
      const first = new FakeWingCloudFunction();
      const second = new FakeWingCloudFunction();
      const meta = {
        requestId: "wing-upgrade-deterministic",
        roleId: "role_wing_deterministic",
        configVersion: "2026.05.03.001",
        timestamp: 1777800000000,
        nonce: "wing"
      };

      first.equip({ meta, wingId: "wing_sword_3" });
      second.equip({ meta, wingId: "wing_sword_3" });

      const firstUpgrade = first.upgrade({ meta, targetWingId: "wing_sword_3" });
      const secondUpgrade = second.upgrade({ meta, targetWingId: "wing_sword_3" });

      expect(firstUpgrade).toEqual(secondUpgrade);
    });

    it("keeps repeated upgrade requests idempotent", () => {
      const wing = new FakeWingCloudFunction();
      const meta = {
        requestId: "wing-upgrade-repeat",
        roleId: "role_wing_idem",
        configVersion: "2026.05.03.001",
        timestamp: 1777800000000,
        nonce: "wing"
      };

      wing.equip({ meta, wingId: "wing_sword_3" });

      const first = wing.upgrade({ meta, targetWingId: "wing_sword_3" });
      const second = wing.upgrade({ meta, targetWingId: "wing_sword_3" });

      expect(first).toEqual(second);
      expect(first.data?.state.blessValue).toBe(20);
      expect(second.data?.state.blessValue).toBe(20);
    });

    it("rejects conflicting wing upgrade idempotency keys", () => {
      const wing = new FakeWingCloudFunction();
      const meta = {
        requestId: "wing-upgrade-conflict",
        roleId: "role_wing_conflict",
        configVersion: "2026.05.03.001",
        timestamp: 1777800000000,
        nonce: "wing"
      };

      wing.equip({ meta, wingId: "wing_sword_3" });
      expect(wing.upgrade({ meta, targetWingId: "wing_sword_3" }).ok).toBe(true);

      const conflict = wing.upgrade({ meta, targetWingId: "wing_sword_2" });

      expect(conflict).toMatchObject({ ok: false, errorCode: "ERR_WING_IDEMPOTENCY_CONFLICT" });
    });
  });
});
