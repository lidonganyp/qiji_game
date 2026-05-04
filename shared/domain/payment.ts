import type {
  PaymentOrderStatus,
  PaymentOrderView,
  ShopPayCreateRequest,
  ShopPayCreateResponse,
  PayCallbackRequest,
  PayCallbackResponse
} from "../types/payment.types.js";
import type { ForgeReward } from "../types/forge.types.js";
import type { AssetLedgerEntry, PlayerAssetState } from "../types/asset.types.js";

export type {
  PaymentOrderStatus,
  PaymentOrderView,
  ShopPayCreateRequest,
  ShopPayCreateResponse,
  PayCallbackRequest,
  PayCallbackResponse
};

const ORDER_TIMEOUT_MS = 15 * 60 * 1000;

const PRODUCTS: Record<string, { amount: number; rewards: ForgeReward[] }> = {
  "product_1": { amount: 1, rewards: [{ itemId: "bound_jade", amount: 10, bindRule: "bound" }, { itemId: "item_refine_stone", amount: 20, bindRule: "bound" }] },
  "product_6": { amount: 6, rewards: [{ itemId: "bound_jade", amount: 60, bindRule: "bound" }, { itemId: "growth_orange_weapon", amount: 1, bindRule: "bound" }] },
  "product_30": { amount: 30, rewards: [{ itemId: "bound_jade", amount: 300, bindRule: "bound" }, { itemId: "monthly_card", amount: 1, bindRule: "bound" }] },
  "product_68": { amount: 68, rewards: [{ itemId: "bound_jade", amount: 680, bindRule: "bound" }, { itemId: "battle_pass_premium", amount: 1, bindRule: "bound" }] },
  "product_98": { amount: 98, rewards: [{ itemId: "bound_jade", amount: 980, bindRule: "bound" }, { itemId: "growth_fund", amount: 1, bindRule: "bound" }] },
  "product_128": { amount: 128, rewards: [{ itemId: "bound_jade", amount: 1280, bindRule: "bound" }, { itemId: "lifetime_card", amount: 1, bindRule: "bound" }] }
};

export function getProduct(productId: string) {
  return PRODUCTS[productId] ?? null;
}

export function createPaymentOrder(
  orderId: string,
  roleId: string,
  productId: string,
  nowMs: number
): PaymentOrderView | null {
  const product = getProduct(productId);
  if (!product) return null;

  return {
    orderId,
    roleId,
    productId,
    amount: product.amount,
    currencyType: "cny",
    status: "created"
  };
}

export function isOrderExpired(order: PaymentOrderView, nowMs: number): boolean {
  return order.status === "created" && (nowMs - extractTimestamp(order.orderId)) > ORDER_TIMEOUT_MS;
}

function extractTimestamp(orderId: string): number {
  const parts = orderId.split("_");
  const ts = parseInt(parts[parts.length - 1], 10);
  return isNaN(ts) ? 0 : ts;
}

export function markOrderPaid(order: PaymentOrderView, channelTradeNo: string): PaymentOrderView {
  if (order.status !== "created") return order;
  return { ...order, status: "paid", channelTradeNo };
}

export function markOrderDelivered(order: PaymentOrderView): PaymentOrderView {
  if (order.status !== "paid") return order;
  return { ...order, status: "delivered" };
}

export function markOrderRiskHold(order: PaymentOrderView): PaymentOrderView {
  return { ...order, status: "risk_hold" };
}

export function getOrderRewards(productId: string): ForgeReward[] {
  return PRODUCTS[productId]?.rewards ?? [];
}

export function validatePayCallback(
  callback: PayCallbackRequest,
  order: PaymentOrderView
): { valid: boolean; reason?: string } {
  if (callback.sandboxSignature !== "sandbox-ok") {
    return { valid: false, reason: "invalid_signature" };
  }

  if (callback.paidAmount !== order.amount) {
    return { valid: false, reason: "amount_mismatch" };
  }

  if (order.status === "delivered") {
    return { valid: false, reason: "already_delivered" };
  }

  if (order.status === "risk_hold") {
    return { valid: false, reason: "order_risk_held" };
  }

  return { valid: true };
}

export function buildPayCallbackResponse(
  order: PaymentOrderView,
  rewards: ForgeReward[],
  assetApplied: boolean,
  ledgerEntries: AssetLedgerEntry[],
  assetSnapshot: PlayerAssetState
): PayCallbackResponse {
  return {
    order,
    rewards,
    assetApplied,
    ledgerEntries,
    assetSnapshot
  };
}

export function generateOrderId(roleId: string, productId: string, nowMs: number): string {
  return `order_${roleId}_${productId}_${nowMs}`;
}
