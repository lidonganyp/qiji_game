import type { ApiRequestMeta } from "./api.types.js";
import type { AssetLedgerEntry, PlayerAssetState } from "./asset.types.js";
import type { ForgeReward } from "./forge.types.js";

export type PaymentOrderStatus = "created" | "paid" | "delivered" | "risk_hold";

export interface PaymentOrderView {
  orderId: string;
  roleId: string;
  productId: string;
  amount: number;
  currencyType: "cny";
  status: PaymentOrderStatus;
  channelTradeNo?: string;
}

export interface ShopPayCreateRequest {
  meta: ApiRequestMeta;
  productId: string;
  scene: "mvp_sandbox" | "shop" | "first_charge";
}

export interface ShopPayCreateResponse {
  requestId: string;
  order: PaymentOrderView;
  sandboxPayParams: {
    provider: "sandbox";
    orderId: string;
    amount: number;
  };
}

export interface PayCallbackRequest {
  orderId: string;
  channelTradeNo: string;
  paidAmount: number;
  status: "success" | "failed";
  sandboxSignature: "sandbox-ok";
  timestamp: number;
}

export interface PayCallbackResponse {
  order: PaymentOrderView;
  rewards: ForgeReward[];
  assetApplied: boolean;
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
}
