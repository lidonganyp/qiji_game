import { describe, expect, it } from "vitest";
import { FakeForgeCloudFunction } from "../server/cloudfunctions/forge/index.js";
import { FakePaymentCloudFunction } from "../server/cloudfunctions/payment/index.js";
import { FakeSnapshotCloudFunction } from "../server/cloudfunctions/snapshot/index.js";
import { InMemoryAssetStore } from "../server/runtime/inMemoryAssetStore.js";
import type { ApiRequestMeta } from "../shared/types/api.types.js";
import { loadConfigRecords } from "../tools/config-pub/load-records.js";

const meta: ApiRequestMeta = {
  requestId: "snapshot-test-001",
  roleId: "role_snapshot_001",
  configVersion: "2026.05.03.001",
  timestamp: 1777800000000,
  nonce: "snapshot",
};

describe("MVP snapshot/get", () => {
  it("returns an empty role snapshot before asset writes", () => {
    const snapshot = new FakeSnapshotCloudFunction();

    const result = snapshot.get({ meta });

    expect(result.ok).toBe(true);
    expect(result.data).toMatchObject({
      role: {
        roleId: "role_snapshot_001",
        name: "玄铁客",
        level: 1,
        classId: "class_sword_001",
      },
      balances: {},
      inventorySummary: {
        capacity: 40,
        used: 0,
        free: 40,
        full: false,
      },
      inventory: [],
      equipment: {
        equippedCount: 0,
        buildTags: [],
      },
      ledgerSeq: 0,
      ledgerDelta: [],
    });
    expect(result.data?.equipment.slots.map((slot) => slot.slot)).toEqual([
      "main_weapon",
      "off_weapon",
      "helmet",
      "armor",
      "leggings",
      "gloves",
      "boots",
      "necklace",
      "ring_left",
      "ring_right",
    ]);
    expect(result.data?.redDots).toContainEqual({
      entryKey: "equipment",
      count: 1,
      priority: "medium",
    });
  });

  it("returns balances and ledger deltas after forge and payment grants", () => {
    const records = loadConfigRecords("config-data/json");
    const assetStore = new InMemoryAssetStore();
    const forge = new FakeForgeCloudFunction(records, assetStore);
    const payment = new FakePaymentCloudFunction(records, assetStore);
    const snapshot = new FakeSnapshotCloudFunction(assetStore);

    const enter = forge.enter({ meta, stageId: "forge_stage_001" });
    expect(enter.ok).toBe(true);
    const complete = forge.complete({ meta, runId: enter.data!.runId });
    expect(complete.ok).toBe(true);

    const order = payment.createOrder({
      meta: { ...meta, requestId: "snapshot-pay-001" },
      productId: "shop_mvp_sandbox_lingshi_001",
      scene: "mvp_sandbox",
    });
    expect(order.ok).toBe(true);
    const delivered = payment.callback({
      orderId: order.data!.order.orderId,
      channelTradeNo: "snapshot-trade-001",
      paidAmount: 1,
      status: "success",
      sandboxSignature: "sandbox-ok",
      timestamp: 1777800001000,
    });
    expect(delivered.ok).toBe(true);

    const result = snapshot.get({ meta: { ...meta, requestId: "snapshot-get-001" } });

    expect(result.ok).toBe(true);
    const expectedLingshi = result
      .data!.ledgerDelta.filter((entry) => entry.itemId === "item_lingshi")
      .reduce((sum, entry) => sum + entry.amount, 0);
    expect(result.data?.balances.item_lingshi).toBe(expectedLingshi);
    expect(result.data?.inventorySummary).toMatchObject({
      capacity: 40,
      free: 40,
      full: false,
    });
    expect(result.data?.equipment.equippedCount).toBe(0);
    expect(result.data?.ledgerSeq).toBe(2);
    expect(result.data?.ledgerDelta.map((entry) => entry.source)).toEqual(["forge", "payment"]);
    expect(result.data?.redDots).toContainEqual({
      entryKey: "asset_ledger",
      count: 2,
      priority: "low",
    });
  });

  it("supports ledger delta reads by lastLedgerSeq", () => {
    const assetStore = new InMemoryAssetStore();
    const payment = new FakePaymentCloudFunction(loadConfigRecords("config-data/json"), assetStore);
    const snapshot = new FakeSnapshotCloudFunction(assetStore);

    const order = payment.createOrder({
      meta: { ...meta, requestId: "snapshot-pay-002" },
      productId: "shop_mvp_sandbox_lingshi_001",
      scene: "mvp_sandbox",
    });
    expect(order.ok).toBe(true);
    payment.callback({
      orderId: order.data!.order.orderId,
      channelTradeNo: "snapshot-trade-002",
      paidAmount: 1,
      status: "success",
      sandboxSignature: "sandbox-ok",
      timestamp: 1777800001000,
    });

    const result = snapshot.get({
      meta: { ...meta, requestId: "snapshot-get-002" },
      lastLedgerSeq: 1,
    });

    expect(result.ok).toBe(true);
    expect(result.data?.ledgerSeq).toBe(1);
    expect(result.data?.ledgerDelta).toEqual([]);
  });
});
