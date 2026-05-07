import { FakePaymentCloudFunction } from "../server/cloudfunctions/payment/index.js";
import type { ApiRequestMeta } from "../shared/types/api.types.js";
import { loadConfigRecords } from "./config-pub/load-records.js";

const payment = new FakePaymentCloudFunction(loadConfigRecords("config-data/json"));
const meta: ApiRequestMeta = {
  requestId: "mvp-payment-smoke-001",
  roleId: "role_mvp_pay_001",
  configVersion: "2026.05.03.001",
  // Fixed MVP smoke timestamp keeps sandbox payment output reproducible.
  timestamp: 1777800000000,
  nonce: "mvp-payment",
};

const created = payment.createOrder({
  meta,
  productId: "shop_mvp_sandbox_lingshi_001",
  scene: "mvp_sandbox",
});
assertOk(created.ok, "payment create order failed");

const delivered = payment.callback({
  orderId: created.data!.order.orderId,
  channelTradeNo: "mvp-sandbox-trade-001",
  paidAmount: created.data!.order.amount,
  status: "success",
  sandboxSignature: "sandbox-ok",
  timestamp: 1777800001000,
});
assertOk(delivered.ok, "payment callback failed");

const duplicate = payment.callback({
  orderId: created.data!.order.orderId,
  channelTradeNo: "mvp-sandbox-trade-001",
  paidAmount: created.data!.order.amount,
  status: "success",
  sandboxSignature: "sandbox-ok",
  timestamp: 1777800001001,
});
assertOk(duplicate.ok, "payment duplicate callback failed");

console.log(
  JSON.stringify(
    {
      orderId: delivered.data!.order.orderId,
      productId: delivered.data!.order.productId,
      status: delivered.data!.order.status,
      rewards: delivered.data!.rewards,
      firstAssetApplied: delivered.data!.assetApplied,
      duplicateAssetApplied: duplicate.data!.assetApplied,
      balances: duplicate.data!.assetSnapshot.balances,
      ledgerCount: duplicate.data!.assetSnapshot.ledger.length,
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
