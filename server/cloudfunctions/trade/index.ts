import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  TradeListRequest, TradeListResponse,
  TradeListItemRequest, TradeListItemResponse,
  TradeBuyRequest, TradeBuyResponse,
  TradeCancelRequest, TradeCancelResponse,
  TradeListing
} from "../../../shared/types/trade.types.js";
import {
  createTradeListing,
  buyFromListing,
  cancelListing,
  expireListings,
  getDailyListLimit,
  getDailyTradeLimit,
  type TradeStatus
} from "../../../shared/domain/trade.js";

export class FakeTradeCloudFunction {
  private listings: TradeListing[] = [];
  private nextListingId = 1;
  private dailyListCounts = new Map<string, number>();
  private dailyBuyCounts = new Map<string, number>();
  private vipLevels = new Map<string, number>();

  setVipLevel(roleId: string, level: number): void {
    this.vipLevels.set(roleId, level);
  }

  list(request: TradeListRequest): ApiResult<TradeListResponse> {
    this.listings = expireListings(this.listings, Date.now());

    let filtered = this.listings.filter((l) => l.status === "active");
    if (request.filter?.quality) {
      filtered = filtered.filter((l) => l.itemName.includes(request.filter!.quality!));
    }
    if (request.filter?.priceMax) {
      filtered = filtered.filter((l) => l.price <= request.filter!.priceMax!);
    }

    const page = Number.isInteger(request.page) && request.page && request.page > 0 ? request.page : 1;
    const pageSize = Number.isInteger(request.pageSize) && request.pageSize && request.pageSize > 0
      ? Math.min(request.pageSize, 100)
      : 20;
    const start = (page - 1) * pageSize;
    const paged = filtered.slice(start, start + pageSize);

    return { ok: true, data: { listings: paged, total: filtered.length, page } };
  }

  listItem(request: TradeListItemRequest): ApiResult<TradeListItemResponse> {
    try {
      const vipLevel = this.vipLevels.get(request.meta.roleId) ?? 0;
      const todayKey = `${request.meta.roleId}_${new Date().toISOString().slice(0, 10)}`;
      const currentCount = this.dailyListCounts.get(todayKey) ?? 0;

      if (currentCount >= getDailyListLimit(vipLevel)) {
        return { ok: false, errorCode: "daily_list_limit_reached" };
      }

      if (!Number.isInteger(request.price) || request.price <= 0) {
        return { ok: false, errorCode: "invalid_price" };
      }

      const listingId = `listing_${this.nextListingId++}`;
      const listing = createTradeListing(
        listingId,
        request.meta.roleId,
        request.itemId,
        request.itemId,
        1,
        request.price,
        request.currency,
        Date.now()
      );
      if (!listing) {
        return { ok: false, errorCode: "invalid_listing" };
      }

      this.listings.push(listing);
      this.dailyListCounts.set(todayKey, currentCount + 1);

      return { ok: true, data: { listing, stallFee: 100 } };
    } catch (err) {
      return { ok: false, errorCode: "ERR_INTERNAL" };
    }
  }

  buy(request: TradeBuyRequest): ApiResult<TradeBuyResponse> {
    try {
      const listing = this.listings.find((l) => l.listingId === request.listingId);
      if (!listing) return { ok: false, errorCode: "listing_not_found" };

      const vipLevel = this.vipLevels.get(request.meta.roleId) ?? 0;
      const todayKey = `${request.meta.roleId}_${new Date().toISOString().slice(0, 10)}`;
      const currentCount = this.dailyBuyCounts.get(todayKey) ?? 0;

      if (currentCount >= getDailyTradeLimit(vipLevel)) {
        return { ok: false, errorCode: "daily_buy_limit_reached" };
      }

      const result = buyFromListing(listing, request.meta.roleId);
      if (!result.success) {
        return { ok: false, errorCode: result.reason ?? "buy_failed" };
      }

      const idx = this.listings.indexOf(listing);
      this.listings[idx] = { ...listing, status: "sold" as TradeStatus };
      this.dailyBuyCounts.set(todayKey, currentCount + 1);

      return { ok: true, data: { success: true, itemId: listing.itemId, price: listing.price, tax: result.tax } };
    } catch (err) {
      return { ok: false, errorCode: "ERR_INTERNAL" };
    }
  }

  cancel(request: TradeCancelRequest): ApiResult<TradeCancelResponse> {
    const listing = this.listings.find((l) => l.listingId === request.listingId);
    if (!listing) return { ok: false, errorCode: "listing_not_found" };

    const result = cancelListing(listing, request.meta.roleId);
    if (!result.success) {
      return { ok: false, errorCode: result.reason ?? "cancel_failed" };
    }

    const idx = this.listings.indexOf(listing);
    this.listings[idx] = { ...listing, status: "cancelled" as TradeStatus };

    return { ok: true, data: { success: true, itemId: listing.itemId } };
  }
}
