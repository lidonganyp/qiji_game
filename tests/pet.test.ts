import { describe, it, expect } from "vitest";
import {
  createPetState,
  getPetDefinition,
  addPet,
  activatePet,
  deactivatePet,
  getUpgradeCost,
  upgradePet,
  getActivePetBonuses,
  PET_DEFINITIONS
} from "../shared/domain/pet.js";
import { FakePetCloudFunction } from "../server/cloudfunctions/pet/index.js";

describe("Pet Domain", () => {
  describe("createPetState", () => {
    it("should create empty pet state", () => {
      const state = createPetState();
      expect(state.pets).toEqual([]);
      expect(state.activePetId).toBeNull();
    });
  });

  describe("addPet", () => {
    it("should add a new pet", () => {
      const state = createPetState();
      const newState = addPet(state, "pet_black_crystal");
      expect(newState.pets.length).toBe(1);
      expect(newState.pets[0].petId).toBe("pet_black_crystal");
      expect(newState.pets[0].level).toBe(1);
    });

    it("should not add duplicate pet", () => {
      let state = createPetState();
      state = addPet(state, "pet_black_crystal");
      state = addPet(state, "pet_black_crystal");
      expect(state.pets.length).toBe(1);
    });
  });

  describe("activatePet / deactivatePet", () => {
    it("should activate a pet", () => {
      let state = createPetState();
      state = addPet(state, "pet_black_crystal");
      state = activatePet(state, "pet_black_crystal");
      expect(state.activePetId).toBe("pet_black_crystal");
      expect(state.pets[0].isActive).toBe(true);
    });

    it("should not activate unknown pet", () => {
      const state = createPetState();
      const newState = activatePet(state, "unknown");
      expect(newState).toEqual(state);
    });

    it("should deactivate all pets", () => {
      let state = createPetState();
      state = addPet(state, "pet_black_crystal");
      state = activatePet(state, "pet_black_crystal");
      state = deactivatePet(state);
      expect(state.activePetId).toBeNull();
      expect(state.pets[0].isActive).toBe(false);
    });
  });

  describe("getUpgradeCost", () => {
    it("should return cost for level 1 to 2", () => {
      const cost = getUpgradeCost("pet_black_crystal", 1);
      expect(cost).toBeDefined();
      expect(cost!.fragments).toBe(5);
    });

    it("should return null at max level", () => {
      const cost = getUpgradeCost("pet_black_crystal", 5);
      expect(cost).toBeNull();
    });

    it("should return null for unknown pet", () => {
      expect(getUpgradeCost("unknown", 1)).toBeNull();
    });
  });

  describe("upgradePet", () => {
    it("should upgrade pet level", () => {
      let state = createPetState();
      state = addPet(state, "pet_black_crystal");
      const result = upgradePet(state, "pet_black_crystal");
      expect(result).toBeDefined();
      expect(result!.newLevel).toBe(2);
      expect(result!.state.pets[0].level).toBe(2);
    });

    it("should return null at max level", () => {
      let state = createPetState();
      state = addPet(state, "pet_black_crystal");
      state = { ...state, pets: [{ petId: "pet_black_crystal", level: 5, isActive: false }] };
      expect(upgradePet(state, "pet_black_crystal")).toBeNull();
    });
  });

  describe("getActivePetBonuses", () => {
    it("should return zeros when no active pet", () => {
      const state = createPetState();
      const bonuses = getActivePetBonuses(state);
      expect(bonuses.chopAtkBonus).toBe(0);
    });

    it("should return bonuses for active pet", () => {
      let state = createPetState();
      state = addPet(state, "pet_black_crystal");
      state = activatePet(state, "pet_black_crystal");
      const bonuses = getActivePetBonuses(state);
      expect(bonuses.chopAtkBonus).toBe(0.05);
    });
  });

  describe("FakePetCloudFunction", () => {
    const meta = {
      requestId: "pet-upgrade-001",
      roleId: "role_pet_cloud_001",
      configVersion: "2026.05.03.001",
      timestamp: 1777800000000,
      nonce: "pet"
    };

    it("keeps repeated upgrade requests idempotent", () => {
      const pet = new FakePetCloudFunction();
      pet.grantPet(meta.roleId, "pet_black_crystal");

      const first = pet.upgrade({ meta, petId: "pet_black_crystal" });
      const second = pet.upgrade({ meta, petId: "pet_black_crystal" });
      const listed = pet.list({ meta: { ...meta, requestId: "pet-list-after-upgrade" } });

      expect(first).toEqual(second);
      expect(listed.data?.state.pets.find((item) => item.petId === "pet_black_crystal")?.level).toBe(2);
    });

    it("rejects conflicting pet upgrade idempotency keys", () => {
      const pet = new FakePetCloudFunction();
      pet.grantPet(meta.roleId, "pet_black_crystal");
      pet.grantPet(meta.roleId, "pet_holy_wing");

      expect(pet.upgrade({ meta, petId: "pet_black_crystal" }).ok).toBe(true);
      expect(pet.upgrade({ meta, petId: "pet_holy_wing" })).toMatchObject({
        ok: false,
        errorCode: "ERR_PET_IDEMPOTENCY_CONFLICT"
      });
    });
  });
});
