import { describe, expect, it } from "vitest";
import { FakePaymentCloudFunction } from "../server/cloudfunctions/payment/index.js";
import type { ApiRequestMeta } from "../shared/types/api.types.js";
import { loadConfigRecords } from "../tools/config-pub/load-records.js";

const meta: ApiRequestMeta = {
  requestId: "pay-create-001",
  roleId: "role_pay_001",
  configVersion: "2026.05.03.001",
  timestamp: 1777800000000,
  nonce: "pay",
};

describe("MVP payment sandbox", () => {
  it("creates an order and delivers rewards through a sandbox callback", () => {
    const payment = new FakePaymentCloudFunction(loadConfigRecords("config-data/json"));

    const created = payment.createOrder({
      meta,
      productId: "shop_mvp_sandbox_lingshi_001",
      scene: "mvp_sandbox",
    });
    expect(created.ok).toBe(true);
    expect(created.data?.order).toMatchObject({
      productId: "shop_mvp_sandbox_lingshi_001",
      amount: 1,
      status: "created",
    });

    const delivered = payment.callback({
      orderId: created.data!.order.orderId,
      channelTradeNo: "sandbox-trade-001",
      paidAmount: 1,
      status: "success",
      sandboxSignature: "sandbox-ok",
      timestamp: 1777800001000,
    });

    expect(delivered.ok).toBe(true);
    expect(delivered.data?.order.status).toBe("delivered");
    expect(delivered.data?.assetApplied).toBe(true);
    expect(delivered.data?.assetSnapshot.balances.item_lingshi).toBe(100);
    expect(delivered.data?.ledgerEntries).toHaveLength(1);
    expect(delivered.data?.ledgerEntries[0]).toMatchObject({
      source: "payment",
      itemId: "item_lingshi",
      amount: 100,
    });
  });

  it("keeps repeated callbacks idempotent", () => {
    const payment = new FakePaymentCloudFunction(loadConfigRecords("config-data/json"));
    const created = payment.createOrder({
      meta: { ...meta, requestId: "pay-create-002" },
      productId: "shop_mvp_sandbox_lingshi_001",
      scene: "mvp_sandbox",
    });
    expect(created.ok).toBe(true);

    const callback = {
      orderId: created.data!.order.orderId,
      channelTradeNo: "sandbox-trade-002",
      paidAmount: 1,
      status: "success" as const,
      sandboxSignature: "sandbox-ok" as const,
      timestamp: 1777800001000,
    };

    const first = payment.callback(callback);
    const second = payment.callback(callback);

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(first.data?.assetApplied).toBe(true);
    expect(second.data?.assetApplied).toBe(false);
    expect(second.data?.assetSnapshot.balances.item_lingshi).toBe(100);
    expect(second.data?.assetSnapshot.ledger).toHaveLength(1);
  });

  it("rejects amount mismatches before delivery", () => {
    const payment = new FakePaymentCloudFunction(loadConfigRecords("config-data/json"));
    const created = payment.createOrder({
      meta: { ...meta, requestId: "pay-create-003" },
      productId: "shop_mvp_sandbox_lingshi_001",
      scene: "mvp_sandbox",
    });
    expect(created.ok).toBe(true);

    const callback = payment.callback({
      orderId: created.data!.order.orderId,
      channelTradeNo: "sandbox-trade-003",
      paidAmount: 2,
      status: "success",
      sandboxSignature: "sandbox-ok",
      timestamp: 1777800001000,
    });

    expect(callback).toMatchObject({
      ok: false,
      errorCode: "ERR_PAY_AMOUNT_MISMATCH",
    });
  });

  it("does not deliver a risk-held order after a later valid callback", () => {
    const payment = new FakePaymentCloudFunction(loadConfigRecords("config-data/json"));
    const created = payment.createOrder({
      meta: { ...meta, requestId: "pay-create-risk-held" },
      productId: "shop_mvp_sandbox_lingshi_001",
      scene: "mvp_sandbox",
    });
    expect(created.ok).toBe(true);

    const mismatch = payment.callback({
      orderId: created.data!.order.orderId,
      channelTradeNo: "sandbox-trade-risk-held-a",
      paidAmount: 2,
      status: "success",
      sandboxSignature: "sandbox-ok",
      timestamp: 1777800001000,
    });
    expect(mismatch.ok).toBe(false);

    const valid = payment.callback({
      orderId: created.data!.order.orderId,
      channelTradeNo: "sandbox-trade-risk-held-b",
      paidAmount: 1,
      status: "success",
      sandboxSignature: "sandbox-ok",
      timestamp: 1777800002000,
    });

    expect(valid).toMatchObject({
      ok: false,
      errorCode: "ERR_PAY_RISK_HOLD",
    });
  });

  it("rejects callbacks with invalid sandbox signatures at runtime", () => {
    const payment = new FakePaymentCloudFunction(loadConfigRecords("config-data/json"));
    const created = payment.createOrder({
      meta: { ...meta, requestId: "pay-create-004" },
      productId: "shop_mvp_sandbox_lingshi_001",
      scene: "mvp_sandbox",
    });
    expect(created.ok).toBe(true);

    const callback = payment.callback({
      orderId: created.data!.order.orderId,
      channelTradeNo: "sandbox-trade-004",
      paidAmount: 1,
      status: "success",
      sandboxSignature: "bad-signature" as "sandbox-ok",
      timestamp: 1777800001000,
    });

    expect(callback).toMatchObject({
      ok: false,
      errorCode: "ERR_PAY_INVALID_SIGNATURE",
    });
  });

  it("scopes create-order idempotency by role", () => {
    const payment = new FakePaymentCloudFunction(loadConfigRecords("config-data/json"));

    const first = payment.createOrder({
      meta: { ...meta, requestId: "pay-create-shared", roleId: "role_pay_a" },
      productId: "shop_mvp_sandbox_lingshi_001",
      scene: "mvp_sandbox",
    });
    const second = payment.createOrder({
      meta: { ...meta, requestId: "pay-create-shared", roleId: "role_pay_b" },
      productId: "shop_mvp_sandbox_lingshi_001",
      scene: "mvp_sandbox",
    });

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(first.data?.order.roleId).toBe("role_pay_a");
    expect(second.data?.order.roleId).toBe("role_pay_b");
    expect(first.data?.order.orderId).not.toBe(second.data?.order.orderId);
  });

  it("rejects create-order idempotency conflicts", () => {
    const payment = new FakePaymentCloudFunction(loadConfigRecords("config-data/json"));

    const first = payment.createOrder({
      meta: { ...meta, requestId: "pay-create-conflict" },
      productId: "shop_mvp_sandbox_lingshi_001",
      scene: "mvp_sandbox",
    });
    const second = payment.createOrder({
      meta: { ...meta, requestId: "pay-create-conflict" },
      productId: "missing_product",
      scene: "mvp_sandbox",
    });

    expect(first.ok).toBe(true);
    expect(second).toMatchObject({ ok: false, errorCode: "ERR_PAY_IDEMPOTENCY_CONFLICT" });
  });
});
