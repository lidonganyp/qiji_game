import { describe, it, expect } from "vitest";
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
  expireListings
} from "../shared/domain/trade.js";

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
      expect(listing.listingId).toBe("L1");
      expect(listing.status).toBe("active");
      expect(listing.expiresAt).toBeGreaterThan(now);
    });
  });

  describe("buyFromListing", () => {
    it("should allow buying active listing", () => {
      const now = Date.now();
      const listing = createTradeListing("L1", "seller1", "item1", "神剑", 1, 1000, "lingshi", now);
      const result = buyFromListing(listing, "buyer1");
      expect(result.success).toBe(true);
      expect(result.tax).toBe(50);
    });

    it("should not allow buying own listing", () => {
      const now = Date.now();
      const listing = createTradeListing("L1", "seller1", "item1", "神剑", 1, 1000, "lingshi", now);
      const result = buyFromListing(listing, "seller1");
      expect(result.success).toBe(false);
    });

    it("should not allow buying sold listing", () => {
      const now = Date.now();
      const listing = { ...createTradeListing("L1", "seller1", "item1", "神剑", 1, 1000, "lingshi", now), status: "sold" as const };
      const result = buyFromListing(listing, "buyer1");
      expect(result.success).toBe(false);
    });
  });

  describe("cancelListing", () => {
    it("should allow owner to cancel", () => {
      const now = Date.now();
      const listing = createTradeListing("L1", "seller1", "item1", "神剑", 1, 1000, "lingshi", now);
      expect(cancelListing(listing, "seller1").success).toBe(true);
    });

    it("should not allow non-owner to cancel", () => {
      const now = Date.now();
      const listing = createTradeListing("L1", "seller1", "item1", "神剑", 1, 1000, "lingshi", now);
      expect(cancelListing(listing, "other").success).toBe(false);
    });
  });

  describe("expireListings", () => {
    it("should expire old listings", () => {
      const now = Date.now();
      const listing = createTradeListing("L1", "seller1", "item1", "神剑", 1, 1000, "lingshi", now - 25 * 60 * 60 * 1000);
      const result = expireListings([listing], now);
      expect(result[0].status).toBe("expired");
    });
  });
});
