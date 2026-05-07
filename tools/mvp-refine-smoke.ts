import { FakeRefineCloudFunction } from "../server/cloudfunctions/refine/index.js";
import { InMemoryAssetStore } from "../server/runtime/inMemoryAssetStore.js";
import type { ApiRequestMeta } from "../shared/types/api.types.js";
import { loadConfigRecords } from "./config-pub/load-records.js";

const assetStore = new InMemoryAssetStore();
const refine = new FakeRefineCloudFunction(loadConfigRecords("config-data/json"), assetStore);
const meta: ApiRequestMeta = {
  requestId: "mvp-refine-smoke-001",
  roleId: "role_mvp_refine_001",
  configVersion: "2026.05.03.001",
  // Fixed MVP smoke timestamp keeps refine output reproducible.
  timestamp: 1777800000000,
  nonce: "mvp-refine",
};

assetStore.addEquipment({
  roleId: meta.roleId,
  equipment: {
    equipId: "equip_smoke_refine_001",
    tierId: "equip_tier_001",
    slot: "main_weapon",
    quality: "orange",
    levelReq: 1,
    bindRule: "bound",
    battleScore: 88,
  },
});
assetStore.grantRewards({
  roleId: meta.roleId,
  rewards: [{ itemId: "item_refine_stone", amount: 10, bindRule: "bound" }],
  source: "gm",
  operationId: "gm:mvp-refine-stones",
  createdAt: 1777800000000,
});

const first = refine.attempt({ meta, equipId: "equip_smoke_refine_001", targetLevel: 1 });
assertOk(first.ok, "refine +1 failed");

const duplicate = refine.attempt({ meta, equipId: "equip_smoke_refine_001", targetLevel: 1 });
assertOk(duplicate.ok, "refine duplicate failed");

const second = refine.attempt({
  meta: { ...meta, requestId: "mvp-refine-smoke-002" },
  equipId: "equip_smoke_refine_001",
  targetLevel: 2,
});
assertOk(second.ok, "refine +2 failed");

console.log(
  JSON.stringify(
    {
      first: {
        success: first.data!.success,
        applied: first.data!.applied,
        previousLevel: first.data!.previousLevel,
        resolvedLevel: first.data!.resolvedLevel,
        consumed: first.data!.consumed,
      },
      duplicateApplied: duplicate.data!.applied,
      second: {
        success: second.data!.success,
        resolvedLevel: second.data!.resolvedLevel,
        consumed: second.data!.consumed,
      },
      inventory: second.data!.assetSnapshot.inventory,
      refineLedgerCount: second.data!.assetSnapshot.ledger.filter(
        (entry) => entry.source === "refine",
      ).length,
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
