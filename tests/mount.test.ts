import { describe, it, expect } from "vitest";
import {
  createMountState,
  getMountDefinition,
  addMount,
  activateMount,
  deactivateMount,
  getUpgradeCost,
  upgradeMount,
  getActiveMountBonuses
} from "../shared/domain/mount.js";

describe("Mount Domain", () => {
  describe("createMountState", () => {
    it("should create empty mount state", () => {
      const state = createMountState();
      expect(state.mounts).toEqual([]);
      expect(state.activeMountId).toBeNull();
    });
  });

  describe("addMount", () => {
    it("should add a new mount", () => {
      const state = createMountState();
      const newState = addMount(state, "mount_unicorn");
      expect(newState.mounts.length).toBe(1);
      expect(newState.mounts[0].level).toBe(1);
    });

    it("should not add duplicate mount", () => {
      let state = createMountState();
      state = addMount(state, "mount_unicorn");
      state = addMount(state, "mount_unicorn");
      expect(state.mounts.length).toBe(1);
    });
  });

  describe("activateMount / deactivateMount", () => {
    it("should activate a mount", () => {
      let state = createMountState();
      state = addMount(state, "mount_unicorn");
      state = activateMount(state, "mount_unicorn");
      expect(state.activeMountId).toBe("mount_unicorn");
    });

    it("should deactivate all mounts", () => {
      let state = createMountState();
      state = addMount(state, "mount_unicorn");
      state = activateMount(state, "mount_unicorn");
      state = deactivateMount(state);
      expect(state.activeMountId).toBeNull();
    });
  });

  describe("upgradeMount", () => {
    it("should upgrade mount level", () => {
      let state = createMountState();
      state = addMount(state, "mount_unicorn");
      const result = upgradeMount(state, "mount_unicorn");
      expect(result).toBeDefined();
      expect(result!.newLevel).toBe(2);
    });

    it("should return null at max level", () => {
      let state = createMountState();
      state = addMount(state, "mount_unicorn");
      state = { ...state, mounts: [{ mountId: "mount_unicorn", level: 5, isActive: false }] };
      expect(upgradeMount(state, "mount_unicorn")).toBeNull();
    });
  });

  describe("getActiveMountBonuses", () => {
    it("should return zeros when no active mount", () => {
      const state = createMountState();
      const bonuses = getActiveMountBonuses(state);
      expect(bonuses.offlineBonus).toBe(0);
    });

    it("should return bonuses for active mount", () => {
      let state = createMountState();
      state = addMount(state, "mount_unicorn");
      state = activateMount(state, "mount_unicorn");
      const bonuses = getActiveMountBonuses(state);
      expect(bonuses.offlineBonus).toBe(0.05);
    });
  });
});
