import { FakeEquipmentCloudFunction } from "../server/cloudfunctions/equipment/index.js";
import { FakeSnapshotCloudFunction } from "../server/cloudfunctions/snapshot/index.js";
import { InMemoryAssetStore } from "../server/runtime/inMemoryAssetStore.js";
import type { ApiRequestMeta } from "../shared/types/api.types.js";

const assetStore = new InMemoryAssetStore();
const equipment = new FakeEquipmentCloudFunction(assetStore);
const snapshot = new FakeSnapshotCloudFunction(assetStore);
const meta: ApiRequestMeta = {
  requestId: "mvp-equipment-smoke-001",
  roleId: "role_mvp_equipment_001",
  configVersion: "2026.05.03.001",
  // Fixed MVP smoke timestamp keeps equipment output reproducible.
  timestamp: 1777800000000,
  nonce: "mvp-equipment",
};

assetStore.addEquipment({
  roleId: meta.roleId,
  equipment: {
    equipId: "equip_smoke_weapon_001",
    tierId: "equip_tier_001",
    slot: "main_weapon",
    quality: "orange",
    levelReq: 1,
    bindRule: "bound",
    buildTags: ["crit"],
    battleScore: 88,
  },
});

const before = equipment.list({ meta });
assertOk(before.ok, "equipment list failed");

const equipped = equipment.equip({
  meta: { ...meta, requestId: "mvp-equipment-equip-001" },
  equipId: "equip_smoke_weapon_001",
});
assertOk(equipped.ok, "equipment equip failed");

const unequipped = equipment.unequip({
  meta: { ...meta, requestId: "mvp-equipment-unequip-001" },
  equipId: "equip_smoke_weapon_001",
});
assertOk(unequipped.ok, "equipment unequip failed");

const decomposed = equipment.decompose({
  meta: { ...meta, requestId: "mvp-equipment-decompose-001" },
  equipIds: ["equip_smoke_weapon_001"],
  confirmQuality: "orange",
});
assertOk(decomposed.ok, "equipment decompose failed");

const current = snapshot.get({
  meta: { ...meta, requestId: "mvp-equipment-snapshot-001" },
});
assertOk(current.ok, "snapshot after equipment flow failed");

console.log(
  JSON.stringify(
    {
      initialBackpack: before.data!.backpack.map((item) => item.equipId),
      equipBattleScoreDelta: equipped.data!.battleScoreDelta,
      unequipBattleScoreDelta: unequipped.data!.battleScoreDelta,
      decomposeRewards: decomposed.data!.rewards,
      removedEquipIds: decomposed.data!.removedEquipIds,
      inventorySummary: current.data!.inventorySummary,
      backpackEquipmentCount: current.data!.equipment.backpack.length,
      ledgerSources: current.data!.ledgerDelta.map((entry) => entry.source),
      ledgerCount: current.data!.ledgerSeq,
    },
    null,
    2,
  ),
);

function assertOk(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}
