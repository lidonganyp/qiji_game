import { describe, expect, it } from "vitest";
import {
  createEquipmentInstance,
  createPlayerAssetState,
  decomposeEquipment,
  equipItem,
  getInventorySummary,
  MVP_INVENTORY_CAPACITY,
  grantRewards,
  unequipItem,
} from "../shared/domain/assets.js";

describe("shared/domain asset grants", () => {
  it("adds currency rewards and writes ledger entries", () => {
    const result = grantRewards({
      state: createPlayerAssetState("role_asset_001"),
      rewards: [{ itemId: "item_lingshi", amount: 32, bindRule: "bound" }],
      source: "forge",
      operationId: "forge:run-001:complete",
      createdAt: 1777800000000,
      currencyItemIds: ["item_lingshi"],
    });

    expect(result.applied).toBe(true);
    expect(result.state.balances.item_lingshi).toBe(32);
    expect(result.state.ledger).toHaveLength(1);
    expect(result.state.ledger[0]).toMatchObject({
      source: "forge",
      operationId: "forge:run-001:complete",
      itemId: "item_lingshi",
      amount: 32,
    });
  });

  it("does not grant the same operation twice", () => {
    const first = grantRewards({
      state: createPlayerAssetState("role_asset_001"),
      rewards: [{ itemId: "item_lingshi", amount: 32, bindRule: "bound" }],
      source: "forge",
      operationId: "forge:run-001:complete",
      createdAt: 1777800000000,
      currencyItemIds: ["item_lingshi"],
    });

    const second = grantRewards({
      state: first.state,
      rewards: [{ itemId: "item_lingshi", amount: 32, bindRule: "bound" }],
      source: "forge",
      operationId: "forge:run-001:complete",
      createdAt: 1777800000001,
      currencyItemIds: ["item_lingshi"],
    });

    expect(second.applied).toBe(false);
    expect(second.state.balances.item_lingshi).toBe(32);
    expect(second.state.ledger).toHaveLength(1);
    expect(second.ledgerEntries).toHaveLength(1);
  });

  it("stacks non-currency inventory rewards by item and bind rule", () => {
    const result = grantRewards({
      state: createPlayerAssetState("role_asset_001"),
      rewards: [
        { itemId: "equip_tier_001", amount: 1, bindRule: "bound" },
        { itemId: "equip_tier_001", amount: 2, bindRule: "bound" },
      ],
      source: "forge",
      operationId: "forge:run-002:complete",
      createdAt: 1777800000000,
      currencyItemIds: ["item_lingshi"],
    });

    expect(result.state.inventory).toEqual([
      { itemId: "equip_tier_001", amount: 3, bindRule: "bound" },
    ]);
  });

  it("rejects new reward stacks when backpack capacity is full", () => {
    const state = createPlayerAssetState("role_asset_full_reward");
    for (let index = 0; index < MVP_INVENTORY_CAPACITY; index += 1) {
      state.inventory.push({ itemId: `item_stack_${index}`, amount: 1, bindRule: "bound" });
    }

    const result = grantRewards({
      state,
      rewards: [{ itemId: "new_reward_item", amount: 1, bindRule: "bound" }],
      source: "forge",
      operationId: "forge:full:reward",
      createdAt: 1777800000000,
      currencyItemIds: ["item_lingshi"],
    });

    expect(result).toMatchObject({
      ok: false,
      applied: false,
      errorCode: "ERR_INVENTORY_FULL",
    });
    expect(result.state.inventory).toHaveLength(MVP_INVENTORY_CAPACITY);
    expect(result.state.appliedOperations).not.toContain("forge:full:reward");
  });

  it("allows full backpack reward grants that merge into existing stacks", () => {
    const state = createPlayerAssetState("role_asset_full_stack_reward");
    state.inventory.push({ itemId: "existing_reward_item", amount: 1, bindRule: "bound" });
    for (let index = 1; index < MVP_INVENTORY_CAPACITY; index += 1) {
      state.inventory.push({ itemId: `item_stack_${index}`, amount: 1, bindRule: "bound" });
    }

    const result = grantRewards({
      state,
      rewards: [{ itemId: "existing_reward_item", amount: 2, bindRule: "bound" }],
      source: "forge",
      operationId: "forge:full:stack-reward",
      createdAt: 1777800000000,
      currencyItemIds: ["item_lingshi"],
    });

    expect(result.ok).toBe(true);
    expect(result.state.inventory).toHaveLength(MVP_INVENTORY_CAPACITY);
    expect(result.state.inventory[0]).toMatchObject({ itemId: "existing_reward_item", amount: 3 });
  });

  it("equips backpack equipment and moves replaced equipment back to backpack", () => {
    const state = {
      ...createPlayerAssetState("role_asset_001"),
      equipment: [
        createEquipmentInstance({
          equipId: "equip_old_weapon",
          tierId: "equip_tier_001",
          slot: "main_weapon",
          quality: "blue",
          levelReq: 1,
          bindRule: "bound",
          battleScore: 10,
        }),
        createEquipmentInstance({
          equipId: "equip_new_weapon",
          tierId: "equip_tier_002",
          slot: "main_weapon",
          quality: "purple",
          levelReq: 1,
          bindRule: "bound",
          buildTags: ["crit"],
          battleScore: 25,
        }),
      ],
    };
    state.equipment[0]!.equipped = true;

    const result = equipItem({
      state,
      equipId: "equip_new_weapon",
      operationId: "equipment:equip:new",
      createdAt: 1777800000000,
    });

    expect(result.ok).toBe(true);
    expect(result.ok && result.battleScoreDelta).toBe(15);
    expect(
      result.ok &&
        result.state.equipment.find((item) => item.equipId === "equip_old_weapon")?.equipped,
    ).toBe(false);
    expect(
      result.ok &&
        result.state.equipment.find((item) => item.equipId === "equip_new_weapon")?.equipped,
    ).toBe(true);
    expect(result.ok && result.state.ledger[0]).toMatchObject({
      source: "equipment",
      itemId: "equip_new_weapon",
    });
  });

  it("rejects unequip when backpack capacity is full", () => {
    const state = createPlayerAssetState("role_asset_full");
    state.equipment.push(
      createEquipmentInstance({
        equipId: "equip_equipped",
        tierId: "equip_tier_001",
        slot: "armor",
        quality: "blue",
        levelReq: 1,
        bindRule: "bound",
      }),
    );
    state.equipment[0]!.equipped = true;

    for (let index = 0; index < 40; index += 1) {
      state.inventory.push({ itemId: `item_stack_${index}`, amount: 1, bindRule: "bound" });
    }

    expect(getInventorySummary(state).full).toBe(true);

    const result = unequipItem({
      state,
      equipId: "equip_equipped",
      operationId: "equipment:unequip:full",
      createdAt: 1777800000000,
    });

    expect(result).toMatchObject({
      ok: false,
      errorCode: "ERR_INVENTORY_FULL",
    });
  });

  it("requires confirmation for purple equipment decomposition and writes reward ledger", () => {
    const state = {
      ...createPlayerAssetState("role_asset_decompose"),
      equipment: [
        createEquipmentInstance({
          equipId: "equip_purple_gloves",
          tierId: "equip_tier_001",
          slot: "gloves",
          quality: "purple",
          levelReq: 1,
          bindRule: "bound",
          battleScore: 12,
        }),
      ],
    };

    const blocked = decomposeEquipment({
      state,
      equipIds: ["equip_purple_gloves"],
      operationId: "equipment:decompose:purple",
      createdAt: 1777800000000,
    });
    expect(blocked).toMatchObject({
      ok: false,
      errorCode: "ERR_DECOMPOSE_CONFIRM_REQUIRED",
    });

    const result = decomposeEquipment({
      state,
      equipIds: ["equip_purple_gloves"],
      confirmQuality: "purple",
      operationId: "equipment:decompose:purple",
      createdAt: 1777800000000,
    });

    expect(result.ok).toBe(true);
    expect(result.ok && result.removedEquipIds).toEqual(["equip_purple_gloves"]);
    expect(result.ok && result.rewards).toEqual([
      { itemId: "item_refine_stone", amount: 12, bindRule: "bound" },
    ]);
    expect(result.ok && result.state.inventory).toEqual([
      { itemId: "item_refine_stone", amount: 12, bindRule: "bound" },
    ]);
    expect(result.ok && result.ledgerEntries[0]).toMatchObject({
      source: "equipment",
      itemId: "item_refine_stone",
      amount: 12,
    });
  });

  it("rejects decomposition when rewards would create stacks beyond backpack capacity", () => {
    const state = createPlayerAssetState("role_asset_decompose_full");
    for (let index = 0; index < MVP_INVENTORY_CAPACITY; index += 1) {
      state.inventory.push({ itemId: `item_stack_${index}`, amount: 1, bindRule: "bound" });
    }
    state.equipment.push(
      createEquipmentInstance({
        equipId: "equip_orange_boots",
        tierId: "equip_tier_001",
        slot: "boots",
        quality: "orange",
        levelReq: 1,
        bindRule: "bound",
        battleScore: 30,
      }),
    );

    const result = decomposeEquipment({
      state,
      equipIds: ["equip_orange_boots"],
      confirmQuality: "orange",
      operationId: "equipment:decompose:full",
      createdAt: 1777800000000,
    });

    expect(result).toMatchObject({
      ok: false,
      errorCode: "ERR_INVENTORY_FULL",
    });
    expect(state.equipment).toHaveLength(1);
  });
});
