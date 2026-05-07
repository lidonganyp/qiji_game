import { describe, expect, it } from "vitest";
import { FakeEquipmentCloudFunction } from "../server/cloudfunctions/equipment/index.js";
import { FakeSnapshotCloudFunction } from "../server/cloudfunctions/snapshot/index.js";
import { InMemoryAssetStore } from "../server/runtime/inMemoryAssetStore.js";
import type { ApiRequestMeta } from "../shared/types/api.types.js";

const meta: ApiRequestMeta = {
  requestId: "equipment-test-001",
  roleId: "role_equipment_001",
  configVersion: "2026.05.03.001",
  timestamp: 1777800000000,
  nonce: "equipment",
};

describe("MVP equipment inventory flow", () => {
  it("lists backpack equipment and equips it into the snapshot slots", () => {
    const assetStore = new InMemoryAssetStore();
    assetStore.addEquipment({
      roleId: meta.roleId,
      equipment: {
        equipId: "equip_weapon_001",
        tierId: "equip_tier_001",
        slot: "main_weapon",
        quality: "orange",
        levelReq: 1,
        bindRule: "bound",
        buildTags: ["crit"],
        battleScore: 88,
      },
    });
    const equipment = new FakeEquipmentCloudFunction(assetStore);
    const snapshot = new FakeSnapshotCloudFunction(assetStore);

    const list = equipment.list({ meta });
    expect(list.ok).toBe(true);
    expect(list.data?.inventorySummary).toMatchObject({ used: 1, free: 39, full: false });
    expect(list.data?.backpack.map((item) => item.equipId)).toEqual(["equip_weapon_001"]);

    const equipped = equipment.equip({ meta, equipId: "equip_weapon_001" });
    expect(equipped.ok).toBe(true);
    expect(equipped.data?.battleScoreDelta).toBe(88);
    expect(equipped.data?.ledgerEntries[0]).toMatchObject({
      source: "equipment",
      itemId: "equip_weapon_001",
    });

    const current = snapshot.get({ meta: { ...meta, requestId: "equipment-snapshot-001" } });
    expect(current.ok).toBe(true);
    expect(current.data?.inventorySummary).toMatchObject({ used: 0, free: 40 });
    expect(current.data?.equipment.backpack).toEqual([]);
    expect(
      current.data?.equipment.slots.find((slot) => slot.slot === "main_weapon")?.equipment?.equipId,
    ).toBe("equip_weapon_001");
    expect(current.data?.equipment.buildTags).toEqual(["crit"]);
  });

  it("keeps repeated equip requests idempotent", () => {
    const assetStore = new InMemoryAssetStore();
    assetStore.addEquipment({
      roleId: meta.roleId,
      equipment: {
        equipId: "equip_boots_001",
        tierId: "equip_tier_001",
        slot: "boots",
        quality: "blue",
        levelReq: 1,
        bindRule: "bound",
        battleScore: 11,
      },
    });
    const equipment = new FakeEquipmentCloudFunction(assetStore);

    const first = equipment.equip({
      meta: { ...meta, requestId: "equipment-idem-001" },
      equipId: "equip_boots_001",
    });
    const second = equipment.equip({
      meta: { ...meta, requestId: "equipment-idem-001" },
      equipId: "equip_boots_001",
    });

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(first.data?.ledgerEntries).toHaveLength(1);
    expect(second.data?.ledgerEntries).toHaveLength(1);
    expect(second.data?.assetSnapshot.ledger).toHaveLength(1);
    expect(second.data?.battleScoreDelta).toBe(0);
  });

  it("blocks decomposing equipped gear and decomposes confirmed backpack gear", () => {
    const assetStore = new InMemoryAssetStore();
    assetStore.addEquipment({
      roleId: meta.roleId,
      equipment: {
        equipId: "equip_armor_001",
        tierId: "equip_tier_001",
        slot: "armor",
        quality: "purple",
        levelReq: 1,
        bindRule: "bound",
        battleScore: 40,
      },
    });
    const equipment = new FakeEquipmentCloudFunction(assetStore);

    const equipped = equipment.equip({
      meta: { ...meta, requestId: "equipment-equip-armor" },
      equipId: "equip_armor_001",
    });
    expect(equipped.ok).toBe(true);
    expect(
      equipment.decompose({
        meta: { ...meta, requestId: "equipment-decompose-equipped" },
        equipIds: ["equip_armor_001"],
        confirmQuality: "purple",
      }),
    ).toMatchObject({ ok: false, errorCode: "ERR_EQUIPMENT_EQUIPPED" });

    const unequipped = equipment.unequip({
      meta: { ...meta, requestId: "equipment-unequip-armor" },
      equipId: "equip_armor_001",
    });
    expect(unequipped.ok).toBe(true);

    const decomposed = equipment.decompose({
      meta: { ...meta, requestId: "equipment-decompose-armor" },
      equipIds: ["equip_armor_001"],
      confirmQuality: "purple",
    });

    expect(decomposed.ok).toBe(true);
    expect(decomposed.data?.removedEquipIds).toEqual(["equip_armor_001"]);
    expect(decomposed.data?.rewards).toEqual([
      { itemId: "item_refine_stone", amount: 12, bindRule: "bound" },
    ]);
    expect(decomposed.data?.assetSnapshot.equipment).toEqual([]);
  });
});
