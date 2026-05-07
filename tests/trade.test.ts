import { describe, it, expect } from "vitest";
import { createPlayerAssetState } from "../shared/domain/assets.js";
import {
  calculateTradeTax,
  calculateStallFee,
  getDailyTradeLimit,
  getDailyListLimit,
  validateTradePrice,
  isTradeLocked,
  createTradeListing,
  buyFromListing,
  cancelListing,
  expireListings,
} from "../shared/domain/trade.js";
import { FakeTradeCloudFunction } from "../server/cloudfunctions/trade/index.js";
import { InMemoryAssetStore } from "../server/runtime/inMemoryAssetStore.js";

describe("Trade Domain", () => {
  describe("calculateTradeTax", () => {
    it("should calculate 5% tax", () => {
      expect(calculateTradeTax(1000)).toBe(50);
    });

    it("should floor tax", () => {
      expect(calculateTradeTax(99)).toBe(4);
    });
  });

  describe("calculateStallFee", () => {
    it("should calculate hourly fee", () => {
      expect(calculateStallFee(24)).toBe(2400);
    });
  });

  describe("getDailyTradeLimit", () => {
    it("should return base limit for level 0", () => {
      expect(getDailyTradeLimit(0)).toBe(10);
    });

    it("should increase with VIP level", () => {
      expect(getDailyTradeLimit(5)).toBe(15);
    });
  });

  describe("getDailyListLimit", () => {
    it("should return base limit for level 0", () => {
      expect(getDailyListLimit(0)).toBe(3);
    });
  });

  describe("validateTradePrice", () => {
    it("should accept price within range", () => {
      expect(validateTradePrice(100, 100).valid).toBe(true);
    });

    it("should reject price below 50%", () => {
      const result = validateTradePrice(40, 100);
      expect(result.valid).toBe(false);
      expect(result.reason).toBe("price_below_minimum");
    });

    it("should reject price above 300%", () => {
      const result = validateTradePrice(350, 100);
      expect(result.valid).toBe(false);
      expect(result.reason).toBe("price_above_maximum");
    });
  });

  describe("isTradeLocked", () => {
    it("should lock new accounts", () => {
      const now = Date.now();
      const created = now - 3 * 24 * 60 * 60 * 1000;
      expect(isTradeLocked(created, now)).toBe(true);
    });

    it("should unlock old accounts", () => {
      const now = Date.now();
      const created = now - 10 * 24 * 60 * 60 * 1000;
      expect(isTradeLocked(created, now)).toBe(false);
    });
  });

  describe("createTradeListing", () => {
    it("should create a listing", () => {
      const now = Date.now();
      const listing = createTradeListing("L1", "seller1", "item1", "神剑", 1, 1000, "lingshi", now);
      expect(listing?.listingId).toBe("L1");
      expect(listing?.status).toBe("active");
      expect(listing?.expiresAt).toBeGreaterThan(now);
    });

    it("should reject invalid listing values", () => {
      const now = Date.now();
      expect(createTradeListing("L1", "seller1", "item1", "神剑", 1, 0, "lingshi", now)).toBeNull();
      expect(
        createTradeListing("L2", "seller1", "item1", "神剑", 0, 1000, "lingshi", now),
      ).toBeNull();
    });
  });

  describe("buyFromListing", () => {
    it("should allow buying active listing", () => {
      const now = Date.now();
      const listing = createTradeListing(
        "L1",
        "seller1",
        "item1",
        "神剑",
        1,
        1000,
        "lingshi",
        now,
      )!;
      const result = buyFromListing(listing, "buyer1");
      expect(result.success).toBe(true);
      expect(result.tax).toBe(50);
    });

    it("should not allow buying own listing", () => {
      const now = Date.now();
      const listing = createTradeListing(
        "L1",
        "seller1",
        "item1",
        "神剑",
        1,
        1000,
        "lingshi",
        now,
      )!;
      const result = buyFromListing(listing, "seller1");
      expect(result.success).toBe(false);
    });

    it("should not allow buying sold listing", () => {
      const now = Date.now();
      const listing = {
        ...createTradeListing("L1", "seller1", "item1", "神剑", 1, 1000, "lingshi", now)!,
        status: "sold" as const,
      };
      const result = buyFromListing(listing, "buyer1");
      expect(result.success).toBe(false);
    });
  });

  describe("cancelListing", () => {
    it("should allow owner to cancel", () => {
      const now = Date.now();
      const listing = createTradeListing(
        "L1",
        "seller1",
        "item1",
        "神剑",
        1,
        1000,
        "lingshi",
        now,
      )!;
      expect(cancelListing(listing, "seller1").success).toBe(true);
    });

    it("should not allow non-owner to cancel", () => {
      const now = Date.now();
      const listing = createTradeListing(
        "L1",
        "seller1",
        "item1",
        "神剑",
        1,
        1000,
        "lingshi",
        now,
      )!;
      expect(cancelListing(listing, "other").success).toBe(false);
    });
  });

  describe("expireListings", () => {
    it("should expire old listings", () => {
      const now = Date.now();
      const listing = createTradeListing(
        "L1",
        "seller1",
        "item1",
        "神剑",
        1,
        1000,
        "lingshi",
        now - 25 * 60 * 60 * 1000,
      )!;
      const result = expireListings([listing], now);
      expect(result[0].status).toBe("expired");
    });
  });

  describe("FakeTradeCloudFunction", () => {
    const meta = {
      requestId: "trade-cloud-001",
      roleId: "role_trade_cloud_001",
      configVersion: "2026.05.03.001",
      timestamp: 1777800000000,
      nonce: "trade",
    };

    it("caps list page size and normalizes invalid pages", () => {
      const assetStore = new InMemoryAssetStore();
      const seller = createPlayerAssetState(meta.roleId);
      seller.inventory = Array.from({ length: 120 }, (_, index) => ({
        itemId: `item_${index}`,
        amount: 1,
        bindRule: "unbound" as const,
      }));
      assetStore.setSnapshotForTesting(seller);
      const trade = new FakeTradeCloudFunction(assetStore);
      trade.setVipLevel(meta.roleId, 200);
      for (let index = 0; index < 120; index += 1) {
        const listed = trade.listItem({
          meta: { ...meta, requestId: `trade-list-${index}` },
          itemId: `item_${index}`,
          price: 100 + index,
          currency: "lingshi",
        });
        expect(listed.ok).toBe(true);
      }

      const result = trade.list({ meta, page: 0, pageSize: 1000 });

      expect(result.ok).toBe(true);
      expect(result.data?.page).toBe(1);
      expect(result.data?.listings).toHaveLength(100);
      expect(result.data?.total).toBe(120);
    });

    it("rejects invalid listing prices at the cloud boundary", () => {
      const trade = new FakeTradeCloudFunction();

      expect(
        trade.listItem({ meta, itemId: "item_bad", price: 0, currency: "lingshi" }),
      ).toMatchObject({
        ok: false,
        errorCode: "invalid_price",
      });
    });

    it("rejects listing items the seller does not own", () => {
      const trade = new FakeTradeCloudFunction();

      expect(
        trade.listItem({ meta, itemId: "missing_item", price: 100, currency: "lingshi" }),
      ).toMatchObject({
        ok: false,
        errorCode: "ERR_TRADE_ITEM_NOT_OWNED",
      });
    });

    it("rejects listing bound items", () => {
      const assetStore = new InMemoryAssetStore();
      const seller = createPlayerAssetState(meta.roleId);
      seller.inventory = [{ itemId: "item_refine_stone", amount: 1, bindRule: "bound" }];
      assetStore.setSnapshotForTesting(seller);
      const trade = new FakeTradeCloudFunction(assetStore);

      const result = trade.listItem({
        meta,
        itemId: "item_refine_stone",
        price: 100,
        currency: "lingshi",
      });

      expect(result).toMatchObject({ ok: false, errorCode: "ERR_TRADE_BOUND_ITEM" });
      expect(assetStore.getSnapshot(meta.roleId).inventory).toEqual([
        { itemId: "item_refine_stone", amount: 1, bindRule: "bound" },
      ]);
    });

    it("settles buy by moving reserved item and currency between asset ledgers", () => {
      const assetStore = new InMemoryAssetStore();
      const seller = createPlayerAssetState(meta.roleId);
      seller.inventory = [{ itemId: "item_refine_stone", amount: 1, bindRule: "unbound" }];
      assetStore.setSnapshotForTesting(seller);
      const buyer = createPlayerAssetState("role_trade_buyer_001");
      buyer.balances.item_lingshi = 100;
      assetStore.setSnapshotForTesting(buyer);
      const trade = new FakeTradeCloudFunction(assetStore);

      const listed = trade.listItem({
        meta,
        itemId: "item_refine_stone",
        price: 100,
        currency: "lingshi",
      });
      expect(listed.ok).toBe(true);
      expect(listed.data?.assetSnapshot.inventory).toEqual([]);

      const bought = trade.buy({
        meta: { ...meta, requestId: "trade-buy-asset", roleId: "role_trade_buyer_001" },
        listingId: listed.data!.listing.listingId,
      });

      expect(bought.ok).toBe(true);
      expect(bought.data?.buyerAssetSnapshot.inventory).toEqual([
        { itemId: "item_refine_stone", amount: 1, bindRule: "unbound" },
      ]);
      expect(bought.data?.buyerAssetSnapshot.balances.item_lingshi).toBe(0);
      expect(bought.data?.sellerAssetSnapshot.balances.item_lingshi).toBe(95);
      expect(bought.data?.ledgerEntries).toHaveLength(3);
    });

    it("keeps repeated list requests idempotent without freezing extra items", () => {
      const assetStore = new InMemoryAssetStore();
      const seller = createPlayerAssetState(meta.roleId);
      seller.inventory = [{ itemId: "item_refine_stone", amount: 2, bindRule: "unbound" }];
      assetStore.setSnapshotForTesting(seller);
      const trade = new FakeTradeCloudFunction(assetStore);

      const first = trade.listItem({
        meta,
        itemId: "item_refine_stone",
        price: 100,
        currency: "lingshi",
      });
      const second = trade.listItem({
        meta,
        itemId: "item_refine_stone",
        price: 100,
        currency: "lingshi",
      });

      expect(first.ok).toBe(true);
      expect(second.ok).toBe(true);
      expect(second.data?.listing.listingId).toBe(first.data?.listing.listingId);
      expect(assetStore.getSnapshot(meta.roleId).inventory).toEqual([
        { itemId: "item_refine_stone", amount: 1, bindRule: "unbound" },
      ]);
      expect(assetStore.getSnapshot(meta.roleId).ledger).toHaveLength(1);
    });

    it("keeps repeated buy requests idempotent without double paying seller", () => {
      const assetStore = new InMemoryAssetStore();
      const seller = createPlayerAssetState(meta.roleId);
      seller.inventory = [{ itemId: "item_refine_stone", amount: 1, bindRule: "unbound" }];
      assetStore.setSnapshotForTesting(seller);
      const buyer = createPlayerAssetState("role_trade_buyer_idempotent");
      buyer.balances.item_lingshi = 200;
      assetStore.setSnapshotForTesting(buyer);
      const trade = new FakeTradeCloudFunction(assetStore);
      const listed = trade.listItem({
        meta,
        itemId: "item_refine_stone",
        price: 100,
        currency: "lingshi",
      });

      const buyMeta = { ...meta, requestId: "trade-buy-idempotent", roleId: buyer.roleId };
      const first = trade.buy({ meta: buyMeta, listingId: listed.data!.listing.listingId });
      const second = trade.buy({ meta: buyMeta, listingId: listed.data!.listing.listingId });

      expect(first.ok).toBe(true);
      expect(second).toEqual(first);
      expect(assetStore.getSnapshot(buyer.roleId).balances.item_lingshi).toBe(100);
      expect(assetStore.getSnapshot(meta.roleId).balances.item_lingshi).toBe(95);
    });

    it("keeps repeated cancel requests idempotent without duplicating released items", () => {
      const assetStore = new InMemoryAssetStore();
      const seller = createPlayerAssetState(meta.roleId);
      seller.inventory = [{ itemId: "item_refine_stone", amount: 1, bindRule: "unbound" }];
      assetStore.setSnapshotForTesting(seller);
      const trade = new FakeTradeCloudFunction(assetStore);
      const listed = trade.listItem({
        meta,
        itemId: "item_refine_stone",
        price: 100,
        currency: "lingshi",
      });

      const cancelMeta = { ...meta, requestId: "trade-cancel-idempotent" };
      const first = trade.cancel({ meta: cancelMeta, listingId: listed.data!.listing.listingId });
      const second = trade.cancel({ meta: cancelMeta, listingId: listed.data!.listing.listingId });

      expect(first.ok).toBe(true);
      expect(second).toEqual(first);
      expect(assetStore.getSnapshot(meta.roleId).inventory).toEqual([
        { itemId: "item_refine_stone", amount: 1, bindRule: "unbound" },
      ]);
    });

    it("returns cancelled listings even if the backpack filled while the item was reserved", () => {
      const assetStore = new InMemoryAssetStore();
      const seller = createPlayerAssetState(meta.roleId);
      seller.inventory = [{ itemId: "item_refine_stone", amount: 1, bindRule: "unbound" }];
      seller.equipment = Array.from({ length: 40 }, (_, index) => ({
        equipId: `equip_backpack_${index}`,
        tierId: "equip_tier_001",
        slot: "main_weapon" as const,
        quality: "white" as const,
        levelReq: 1,
        refineLevel: 0,
        blessValue: 0,
        appendLevel: 0,
        bindRule: "bound" as const,
        affixes: [],
        buildTags: [],
        battleScore: 0,
        equipped: false,
      }));
      assetStore.setSnapshotForTesting(seller);
      const trade = new FakeTradeCloudFunction(assetStore);
      const listed = trade.listItem({
        meta,
        itemId: "item_refine_stone",
        price: 100,
        currency: "lingshi",
      });
      expect(listed.ok).toBe(true);

      const cancelled = trade.cancel({
        meta: { ...meta, requestId: "trade-cancel-full-backpack" },
        listingId: listed.data!.listing.listingId,
      });

      expect(cancelled.ok).toBe(true);
      expect(assetStore.getSnapshot(meta.roleId).inventory).toEqual([
        { itemId: "item_refine_stone", amount: 1, bindRule: "unbound" },
      ]);
    });

    it("releases reserved items when active listings expire", () => {
      const assetStore = new InMemoryAssetStore();
      const seller = createPlayerAssetState(meta.roleId);
      seller.inventory = [{ itemId: "item_refine_stone", amount: 1, bindRule: "unbound" }];
      assetStore.setSnapshotForTesting(seller);
      const trade = new FakeTradeCloudFunction(assetStore);
      const listed = trade.listItem({
        meta,
        itemId: "item_refine_stone",
        price: 100,
        currency: "lingshi",
      });
      expect(listed.ok).toBe(true);

      const listing = listed.data!.listing;
      const result = trade.list({
        meta: { ...meta, timestamp: listing.expiresAt + 1 },
        page: 1,
        pageSize: 20,
      });

      expect(result.ok).toBe(true);
      expect(result.data?.total).toBe(0);
      expect(assetStore.getSnapshot(meta.roleId).inventory).toEqual([
        { itemId: "item_refine_stone", amount: 1, bindRule: "unbound" },
      ]);
    });
  });
});
