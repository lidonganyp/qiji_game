import { FakeForgeCloudFunction } from "../server/cloudfunctions/forge/index.js";
import { FakePaymentCloudFunction } from "../server/cloudfunctions/payment/index.js";
import { FakeSnapshotCloudFunction } from "../server/cloudfunctions/snapshot/index.js";
import { InMemoryAssetStore } from "../server/runtime/inMemoryAssetStore.js";
import type { ApiRequestMeta } from "../shared/types/api.types.js";
import { loadConfigRecords } from "./config-pub/load-records.js";

const records = loadConfigRecords("config-data/json");
const assetStore = new InMemoryAssetStore();
const forge = new FakeForgeCloudFunction(records, assetStore);
const payment = new FakePaymentCloudFunction(records, assetStore);
const snapshot = new FakeSnapshotCloudFunction(assetStore);
const meta: ApiRequestMeta = {
  requestId: "mvp-snapshot-smoke-001",
  roleId: "role_mvp_snapshot_001",
  configVersion: "2026.05.03.001",
  // Fixed MVP smoke timestamp keeps snapshot output reproducible.
  timestamp: 1777800000000,
  nonce: "mvp-snapshot",
};

const enter = forge.enter({ meta, stageId: "forge_stage_001" });
assertOk(enter.ok, "forge enter failed");

const complete = forge.complete({ meta, runId: enter.data!.runId });
assertOk(complete.ok, "forge complete failed");

const created = payment.createOrder({
  meta: { ...meta, requestId: "mvp-snapshot-payment-001" },
  productId: "shop_mvp_sandbox_lingshi_001",
  scene: "mvp_sandbox",
});
assertOk(created.ok, "payment create failed");

const delivered = payment.callback({
  orderId: created.data!.order.orderId,
  channelTradeNo: "mvp-snapshot-trade-001",
  paidAmount: created.data!.order.amount,
  status: "success",
  sandboxSignature: "sandbox-ok",
  timestamp: 1777800001000,
});
assertOk(delivered.ok, "payment callback failed");

const current = snapshot.get({
  meta: { ...meta, requestId: "mvp-snapshot-get-001" },
});
assertOk(current.ok, "snapshot get failed");

console.log(
  JSON.stringify(
    {
      role: current.data!.role,
      balances: current.data!.balances,
      inventorySummary: current.data!.inventorySummary,
      inventoryCount: current.data!.inventory.length,
      equipmentSlots: current.data!.equipment.slots.length,
      equippedCount: current.data!.equipment.equippedCount,
      buildTags: current.data!.equipment.buildTags,
      ledgerSeq: current.data!.ledgerSeq,
      ledgerSources: current.data!.ledgerDelta.map((entry) => entry.source),
      redDots: current.data!.redDots,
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
