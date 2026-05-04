import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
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
import { InMemoryAssetStore } from "../../runtime/inMemoryAssetStore.js";

interface ReservedListing {
  bindRule: "unbound";
}

interface ListItemRequestRecord {
  itemId: string;
  price: number;
  currency: TradeListItemRequest["currency"];
  response: TradeListItemResponse;
}

interface BuyRequestRecord {
  listingId: string;
  response: TradeBuyResponse;
}

interface CancelRequestRecord {
  listingId: string;
  response: TradeCancelResponse;
}

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakeTradeCloudFunction() as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakeTradeCloudFunction {
  private listings: TradeListing[] = [];
  private reservedListings = new Map<string, ReservedListing>();
  private listItemRequests = new Map<string, ListItemRequestRecord>();
  private buyRequests = new Map<string, BuyRequestRecord>();
  private cancelRequests = new Map<string, CancelRequestRecord>();
  private nextListingId = 1;
  private dailyListCounts = new Map<string, number>();
  private dailyBuyCounts = new Map<string, number>();
  private vipLevels = new Map<string, number>();

  constructor(private readonly assetStore = new InMemoryAssetStore()) {}

  setVipLevel(roleId: string, level: number): void {
    this.vipLevels.set(roleId, level);
  }

  list(request: TradeListRequest): ApiResult<TradeListResponse> {
    this.expireActiveListings(request.meta.timestamp);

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
      const requestKey = `${request.meta.roleId}:${request.meta.requestId}:trade-list`;
      const existing = this.listItemRequests.get(requestKey);
      if (existing) {
        if (existing.itemId !== request.itemId || existing.price !== request.price || existing.currency !== request.currency) {
          return { ok: false, errorCode: "ERR_TRADE_IDEMPOTENCY_CONFLICT", messageKey: "error.trade_idempotency_conflict" };
        }
        return { ok: true, data: cloneTradeListItemResponse(existing.response) };
      }

      const vipLevel = this.vipLevels.get(request.meta.roleId) ?? 0;
      const todayKey = `${request.meta.roleId}_${currentDayKey(request.meta.timestamp)}`;
      const currentCount = this.dailyListCounts.get(todayKey) ?? 0;

      if (currentCount >= getDailyListLimit(vipLevel)) {
        return { ok: false, errorCode: "daily_list_limit_reached" };
      }

      if (!Number.isInteger(request.price) || request.price <= 0) {
        return { ok: false, errorCode: "invalid_price" };
      }

      const listingId = `listing_${this.nextListingId++}`;
      const reserved = this.assetStore.reserveTradeItem({
        roleId: request.meta.roleId,
        itemId: request.itemId,
        quantity: 1,
        operationId: `trade:${listingId}:reserve`,
        createdAt: request.meta.timestamp
      });
      if (!reserved.ok) {
        return { ok: false, errorCode: reserved.errorCode, messageKey: reserved.messageKey };
      }

      const listing = createTradeListing(
        listingId,
        request.meta.roleId,
        request.itemId,
        request.itemId,
        1,
        request.price,
        request.currency,
        request.meta.timestamp
      );
      if (!listing) {
        this.assetStore.releaseTradeItem({
          roleId: request.meta.roleId,
          itemId: request.itemId,
          quantity: 1,
          bindRule: "unbound",
          operationId: `trade:${listingId}:reserve-rollback`,
          createdAt: request.meta.timestamp
        });
        return { ok: false, errorCode: "invalid_listing" };
      }

      this.listings.push(listing);
      this.reservedListings.set(listingId, { bindRule: "unbound" });
      this.dailyListCounts.set(todayKey, currentCount + 1);

      const response = {
        listing,
        stallFee: 100,
        assetApplied: reserved.applied,
        ledgerEntries: reserved.ledgerEntries,
        assetSnapshot: reserved.state
      };
      this.listItemRequests.set(requestKey, { itemId: request.itemId, price: request.price, currency: request.currency, response });

      return { ok: true, data: cloneTradeListItemResponse(response) };
    } catch (err) {
      return { ok: false, errorCode: "ERR_INTERNAL" };
    }
  }

  buy(request: TradeBuyRequest): ApiResult<TradeBuyResponse> {
    try {
      const requestKey = `${request.meta.roleId}:${request.meta.requestId}:trade-buy`;
      const existing = this.buyRequests.get(requestKey);
      if (existing) {
        if (existing.listingId !== request.listingId) {
          return { ok: false, errorCode: "ERR_TRADE_IDEMPOTENCY_CONFLICT", messageKey: "error.trade_idempotency_conflict" };
        }
        return { ok: true, data: cloneTradeBuyResponse(existing.response) };
      }

      const listing = this.listings.find((l) => l.listingId === request.listingId);
      if (!listing) return { ok: false, errorCode: "listing_not_found" };

      const vipLevel = this.vipLevels.get(request.meta.roleId) ?? 0;
      const todayKey = `${request.meta.roleId}_${currentDayKey(request.meta.timestamp)}`;
      const currentCount = this.dailyBuyCounts.get(todayKey) ?? 0;

      if (currentCount >= getDailyTradeLimit(vipLevel)) {
        return { ok: false, errorCode: "daily_buy_limit_reached" };
      }

      const result = buyFromListing(listing, request.meta.roleId);
      if (!result.success) {
        return { ok: false, errorCode: result.reason ?? "buy_failed" };
      }
      const reserved = this.reservedListings.get(listing.listingId);
      if (!reserved) {
        return { ok: false, errorCode: "listing_asset_not_reserved" };
      }

      const settled = this.assetStore.settleTrade({
        listing,
        buyerRoleId: request.meta.roleId,
        tax: result.tax,
        itemBindRule: reserved.bindRule,
        operationId: `trade:${listing.listingId}:settle:${request.meta.roleId}`,
        createdAt: request.meta.timestamp
      });
      if (!settled.ok) {
        return { ok: false, errorCode: settled.errorCode, messageKey: settled.messageKey };
      }

      const idx = this.listings.indexOf(listing);
      this.listings[idx] = { ...listing, status: "sold" as TradeStatus };
      this.reservedListings.delete(listing.listingId);
      this.dailyBuyCounts.set(todayKey, currentCount + 1);

      const response = {
        success: true,
        itemId: listing.itemId,
        price: listing.price,
        tax: result.tax,
        buyerAssetSnapshot: settled.buyerState,
        sellerAssetSnapshot: settled.sellerState,
        ledgerEntries: settled.ledgerEntries
      };
      this.buyRequests.set(requestKey, { listingId: request.listingId, response });

      return { ok: true, data: cloneTradeBuyResponse(response) };
    } catch (err) {
      return { ok: false, errorCode: "ERR_INTERNAL" };
    }
  }

  cancel(request: TradeCancelRequest): ApiResult<TradeCancelResponse> {
    const requestKey = `${request.meta.roleId}:${request.meta.requestId}:trade-cancel`;
    const existing = this.cancelRequests.get(requestKey);
    if (existing) {
      if (existing.listingId !== request.listingId) {
        return { ok: false, errorCode: "ERR_TRADE_IDEMPOTENCY_CONFLICT", messageKey: "error.trade_idempotency_conflict" };
      }
      return { ok: true, data: cloneTradeCancelResponse(existing.response) };
    }

    const listing = this.listings.find((l) => l.listingId === request.listingId);
    if (!listing) return { ok: false, errorCode: "listing_not_found" };

    const result = cancelListing(listing, request.meta.roleId);
    if (!result.success) {
      return { ok: false, errorCode: result.reason ?? "cancel_failed" };
    }
    const reserved = this.reservedListings.get(listing.listingId);
    if (!reserved) {
      return { ok: false, errorCode: "listing_asset_not_reserved" };
    }
    const released = this.assetStore.releaseTradeItem({
      roleId: request.meta.roleId,
      itemId: listing.itemId,
      quantity: listing.quantity,
      bindRule: reserved.bindRule,
      operationId: `trade:${listing.listingId}:cancel`,
      createdAt: request.meta.timestamp
    });
    if (!released.ok) {
      return { ok: false, errorCode: released.errorCode, messageKey: released.messageKey };
    }

    const idx = this.listings.indexOf(listing);
    this.listings[idx] = { ...listing, status: "cancelled" as TradeStatus };
    this.reservedListings.delete(listing.listingId);

    const response = {
      success: true,
      itemId: listing.itemId,
      assetApplied: released.applied,
      ledgerEntries: released.ledgerEntries,
      assetSnapshot: released.state
    };
    this.cancelRequests.set(requestKey, { listingId: request.listingId, response });

    return { ok: true, data: cloneTradeCancelResponse(response) };
  }

  private expireActiveListings(nowMs: number): void {
    const before = this.listings;
    const after = expireListings(before, nowMs);
    for (let index = 0; index < before.length; index += 1) {
      const previous = before[index];
      const next = after[index];
      if (previous.status !== "active" || next.status !== "expired") {
        continue;
      }

      const reserved = this.reservedListings.get(previous.listingId);
      if (!reserved) {
        continue;
      }

      const released = this.assetStore.releaseTradeItem({
        roleId: previous.sellerRoleId,
        itemId: previous.itemId,
        quantity: previous.quantity,
        bindRule: reserved.bindRule,
        operationId: `trade:${previous.listingId}:expire`,
        createdAt: nowMs
      });
      if (released.ok) {
        this.reservedListings.delete(previous.listingId);
      }
    }
    this.listings = after;
  }
}

function cloneTradeListItemResponse(response: TradeListItemResponse): TradeListItemResponse {
  return {
    listing: { ...response.listing },
    stallFee: response.stallFee,
    assetApplied: response.assetApplied,
    ledgerEntries: response.ledgerEntries.map((entry) => ({ ...entry })),
    assetSnapshot: cloneAssetSnapshot(response.assetSnapshot)
  };
}

function cloneTradeBuyResponse(response: TradeBuyResponse): TradeBuyResponse {
  return {
    success: response.success,
    itemId: response.itemId,
    price: response.price,
    tax: response.tax,
    buyerAssetSnapshot: cloneAssetSnapshot(response.buyerAssetSnapshot),
    sellerAssetSnapshot: cloneAssetSnapshot(response.sellerAssetSnapshot),
    ledgerEntries: response.ledgerEntries.map((entry) => ({ ...entry }))
  };
}

function cloneTradeCancelResponse(response: TradeCancelResponse): TradeCancelResponse {
  return {
    success: response.success,
    itemId: response.itemId,
    assetApplied: response.assetApplied,
    ledgerEntries: response.ledgerEntries.map((entry) => ({ ...entry })),
    assetSnapshot: cloneAssetSnapshot(response.assetSnapshot)
  };
}

function cloneAssetSnapshot(snapshot: TradeListItemResponse["assetSnapshot"]): TradeListItemResponse["assetSnapshot"] {
  return {
    roleId: snapshot.roleId,
    balances: { ...snapshot.balances },
    inventory: snapshot.inventory.map((stack) => ({ ...stack })),
    equipment: snapshot.equipment.map((equipment) => ({
      ...equipment,
      affixes: equipment.affixes.map((affix) => ({ ...affix })),
      buildTags: [...equipment.buildTags]
    })),
    ledger: snapshot.ledger.map((entry) => ({ ...entry })),
    appliedOperations: [...snapshot.appliedOperations]
  };
}

function currentDayKey(timestamp: number): string {
  return new Date(timestamp).toISOString().slice(0, 10);
}
