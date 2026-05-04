export type TradeStatus = "active" | "sold" | "expired" | "cancelled" | "frozen";

export interface TradeListing {
  listingId: string;
  sellerRoleId: string;
  itemId: string;
  itemName: string;
  quantity: number;
  price: number;
  currency: "xiwei_unbound" | "lingshi";
  status: TradeStatus;
  listedAt: number;
  expiresAt: number;
}

export interface TradeListRequest {
  meta: import("./api.types.js").ApiRequestMeta;
  filter?: {
    quality?: string;
    slot?: string;
    levelMin?: number;
    levelMax?: number;
    priceMax?: number;
  };
  page?: number;
  pageSize?: number;
}

export interface TradeListResponse {
  listings: TradeListing[];
  total: number;
  page: number;
}

export interface TradeListItemRequest {
  meta: import("./api.types.js").ApiRequestMeta;
  itemId: string;
  price: number;
  currency: "xiwei_unbound" | "lingshi";
}

export interface TradeListItemResponse {
  listing: TradeListing;
  stallFee: number;
}

export interface TradeBuyRequest {
  meta: import("./api.types.js").ApiRequestMeta;
  listingId: string;
}

export interface TradeBuyResponse {
  success: boolean;
  itemId: string;
  price: number;
  tax: number;
}

export interface TradeCancelRequest {
  meta: import("./api.types.js").ApiRequestMeta;
  listingId: string;
}

export interface TradeCancelResponse {
  success: boolean;
  itemId: string;
}
