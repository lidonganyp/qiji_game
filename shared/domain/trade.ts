import type { TradeListing, TradeStatus } from "../types/trade.types.js";
export type { TradeListing, TradeStatus };

export const TRADE_TAX_RATE = 0.05;
export const STALL_FEE_PER_HOUR = 100;
export const DEFAULT_LISTING_DURATION_MS = 24 * 60 * 60 * 1000;
export const BUY_COOLDOWN_MS = 24 * 60 * 60 * 1000;
export const NEW_ACCOUNT_TRADE_LOCK_DAYS = 7;

export function calculateTradeTax(price: number): number {
  return Math.floor(price * TRADE_TAX_RATE);
}

export function calculateStallFee(hours: number): number {
  return STALL_FEE_PER_HOUR * hours;
}

export function getDailyTradeLimit(vipLevel: number): number {
  return 10 + vipLevel;
}

export function getDailyListLimit(vipLevel: number): number {
  return 3 + vipLevel;
}

export function validateTradePrice(
  price: number,
  referencePrice: number,
): { valid: boolean; reason?: string } {
  const minPrice = Math.floor(referencePrice * 0.5);
  const maxPrice = Math.ceil(referencePrice * 3.0);

  if (price < minPrice) {
    return { valid: false, reason: "price_below_minimum" };
  }
  if (price > maxPrice) {
    return { valid: false, reason: "price_above_maximum" };
  }
  return { valid: true };
}

export function isTradeLocked(accountCreatedAt: number, nowMs: number): boolean {
  const daysSinceCreation = (nowMs - accountCreatedAt) / (24 * 60 * 60 * 1000);
  return daysSinceCreation < NEW_ACCOUNT_TRADE_LOCK_DAYS;
}

export function createTradeListing(
  listingId: string,
  sellerRoleId: string,
  itemId: string,
  itemName: string,
  quantity: number,
  price: number,
  currency: "xianyu_unbound" | "lingshi",
  nowMs: number,
): TradeListing | null {
  if (!sellerRoleId || !itemId || !itemName) {
    return null;
  }
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return null;
  }
  if (!Number.isInteger(price) || price <= 0) {
    return null;
  }

  return {
    listingId,
    sellerRoleId,
    itemId,
    itemName,
    quantity,
    price,
    currency,
    status: "active",
    listedAt: nowMs,
    expiresAt: nowMs + DEFAULT_LISTING_DURATION_MS,
  };
}

export function buyFromListing(
  listing: TradeListing,
  buyerRoleId: string,
): { success: boolean; tax: number; reason?: string } {
  if (
    !Number.isInteger(listing.quantity) ||
    listing.quantity <= 0 ||
    !Number.isInteger(listing.price) ||
    listing.price <= 0
  ) {
    return { success: false, tax: 0, reason: "invalid_listing" };
  }

  if (listing.status !== "active") {
    return { success: false, tax: 0, reason: "listing_not_active" };
  }
  if (listing.sellerRoleId === buyerRoleId) {
    return { success: false, tax: 0, reason: "cannot_buy_own" };
  }

  const tax = calculateTradeTax(listing.price);
  return { success: true, tax };
}

export function cancelListing(
  listing: TradeListing,
  requesterRoleId: string,
): { success: boolean; reason?: string } {
  if (listing.sellerRoleId !== requesterRoleId) {
    return { success: false, reason: "not_owner" };
  }
  if (listing.status !== "active") {
    return { success: false, reason: "listing_not_active" };
  }
  return { success: true };
}

export function expireListings(listings: TradeListing[], nowMs: number): TradeListing[] {
  return listings.map((l) => {
    if (l.status === "active" && l.expiresAt <= nowMs) {
      return { ...l, status: "expired" as TradeStatus };
    }
    return l;
  });
}
