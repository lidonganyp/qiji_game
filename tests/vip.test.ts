import { describe, it, expect } from "vitest";
import {
  createVipState,
  calculateVipLevel,
  addRecharge,
  getComboLimit,
  getBackpackBonus,
  getExtraDungeonCount,
  getDailyRefineStones,
  getExpBonus,
  claimDailyRefineStones,
  resetDailyClaims,
  activateMonthlyCard,
  isMonthlyCardActive,
  activateLifetimeCard,
} from "../shared/domain/vip.js";
import { FakeVipCloudFunction } from "../server/cloudfunctions/vip/index.js";
import { InMemoryAssetStore } from "../server/runtime/inMemoryAssetStore.js";

describe("VIP Domain", () => {
  describe("createVipState", () => {
    it("should create default VIP state", () => {
      const state = createVipState();
      expect(state.vipLevel).toBe(0);
      expect(state.totalRecharged).toBe(0);
      expect(state.monthlyCardExpiry).toBe(0);
      expect(state.lifetimeCard).toBe(false);
    });
  });

  describe("calculateVipLevel", () => {
    it("should return 0 for no recharge", () => {
      expect(calculateVipLevel(0)).toBe(0);
    });

    it("should return 1 for minimal recharge", () => {
      expect(calculateVipLevel(1)).toBe(1);
    });

    it("should return 9 for max recharge", () => {
      expect(calculateVipLevel(10000)).toBe(9);
    });
  });

  describe("addRecharge", () => {
    it("should increase total recharged", () => {
      const state = createVipState();
      const result = addRecharge(state, 100);
      expect(result.state.totalRecharged).toBe(100);
      expect(result.vipLevelChanged).toBe(true);
      expect(result.newVipLevel).toBe(4);
    });

    it("should accumulate recharges", () => {
      const state = createVipState();
      let result = addRecharge(state, 50);
      result = addRecharge(result.state, 50);
      expect(result.state.totalRecharged).toBe(100);
    });
  });

  describe("benefit getters", () => {
    it("should return default combo limit for level 0", () => {
      expect(getComboLimit(createVipState())).toBe(10);
    });

    it("should return increased combo limit for level 9", () => {
      const state = { ...createVipState(), vipLevel: 9 };
      expect(getComboLimit(state)).toBe(35);
    });

    it("should return backpack bonus for VIP", () => {
      const state = { ...createVipState(), vipLevel: 5 };
      expect(getBackpackBonus(state)).toBe(50);
    });

    it("should return extra dungeon count", () => {
      const state = { ...createVipState(), vipLevel: 9 };
      expect(getExtraDungeonCount(state)).toBe(5);
    });

    it("should return daily refine stones", () => {
      const state = { ...createVipState(), vipLevel: 4 };
      expect(getDailyRefineStones(state)).toBe(5);
    });

    it("should return exp bonus", () => {
      const state = { ...createVipState(), vipLevel: 6 };
      expect(getExpBonus(state)).toBe(0.15);
    });
  });

  describe("claimDailyRefineStones", () => {
    it("should claim daily stones", () => {
      const state = { ...createVipState(), vipLevel: 4 };
      const result = claimDailyRefineStones(state);
      expect(result.rewards.length).toBe(1);
      expect(result.rewards[0].amount).toBe(5);
      expect(result.state.dailyRefineClaimed).toBe(true);
    });

    it("should not claim twice", () => {
      const state = { ...createVipState(), vipLevel: 4, dailyRefineClaimed: true };
      const result = claimDailyRefineStones(state);
      expect(result.rewards.length).toBe(0);
    });

    it("should reset daily claims", () => {
      const state = { ...createVipState(), vipLevel: 4, dailyRefineClaimed: true };
      const reset = resetDailyClaims(state);
      expect(reset.dailyRefineClaimed).toBe(false);
    });
  });

  describe("monthly card", () => {
    it("should activate monthly card", () => {
      const state = createVipState();
      const now = Date.now();
      const newState = activateMonthlyCard(state, now);
      expect(newState.monthlyCardExpiry).toBeGreaterThan(now);
    });

    it("should check if monthly card is active", () => {
      const state = createVipState();
      expect(isMonthlyCardActive(state, Date.now())).toBe(false);
    });
  });

  describe("lifetime card", () => {
    it("should activate lifetime card", () => {
      const state = createVipState();
      const newState = activateLifetimeCard(state);
      expect(newState.lifetimeCard).toBe(true);
    });
  });

  describe("FakeVipCloudFunction", () => {
    const meta = {
      requestId: "vip-recharge-001",
      roleId: "role_vip_cloud_001",
      configVersion: "2026.05.03.001",
      timestamp: 1777800000000,
      nonce: "vip",
    };

    it("rejects invalid recharge amounts", () => {
      const vip = new FakeVipCloudFunction();

      expect(vip.recharge({ meta, amount: 0 })).toMatchObject({
        ok: false,
        errorCode: "ERR_INVALID_RECHARGE_AMOUNT",
      });
      expect(
        vip.recharge({ meta: { ...meta, requestId: "vip-recharge-negative" }, amount: -1 }),
      ).toMatchObject({
        ok: false,
        errorCode: "ERR_INVALID_RECHARGE_AMOUNT",
      });
    });

    it("keeps repeated recharge requests idempotent", () => {
      const vip = new FakeVipCloudFunction();

      const first = vip.recharge({ meta, amount: 100 });
      const second = vip.recharge({ meta, amount: 100 });
      const listed = vip.list({ meta: { ...meta, requestId: "vip-list-after-recharge" } });

      expect(first).toEqual(second);
      expect(listed.data?.state.totalRecharged).toBe(100);
      expect(listed.data?.state.vipLevel).toBe(4);
    });

    it("rejects conflicting recharge idempotency keys", () => {
      const vip = new FakeVipCloudFunction();
      expect(vip.recharge({ meta, amount: 100 }).ok).toBe(true);

      expect(vip.recharge({ meta, amount: 300 })).toMatchObject({
        ok: false,
        errorCode: "ERR_VIP_IDEMPOTENCY_CONFLICT",
      });
    });

    it("applies VIP daily rewards to the asset ledger", () => {
      const assetStore = new InMemoryAssetStore();
      const vip = new FakeVipCloudFunction(assetStore);
      expect(vip.recharge({ meta, amount: 100 }).ok).toBe(true);

      const claimed = vip.claimDaily({ meta: { ...meta, requestId: "vip-daily-claim" } });

      expect(claimed.ok).toBe(true);
      expect(claimed.data?.assetApplied).toBe(true);
      expect(claimed.data?.assetSnapshot.inventory).toEqual([
        { itemId: "item_refine_stone", amount: 5, bindRule: "bound" },
      ]);
      expect(assetStore.getSnapshot(meta.roleId).ledger[0]).toMatchObject({ source: "vip" });
    });

    it("allows VIP daily rewards again on the next natural day", () => {
      const assetStore = new InMemoryAssetStore();
      const vip = new FakeVipCloudFunction(assetStore);
      expect(vip.recharge({ meta, amount: 100 }).ok).toBe(true);

      const first = vip.claimDaily({ meta: { ...meta, requestId: "vip-daily-day-1" } });
      const sameDay = vip.claimDaily({ meta: { ...meta, requestId: "vip-daily-day-1-repeat" } });
      const nextDay = vip.claimDaily({
        meta: {
          ...meta,
          requestId: "vip-daily-day-2",
          timestamp: meta.timestamp + 24 * 60 * 60 * 1000,
        },
      });

      expect(first.ok).toBe(true);
      expect(sameDay).toMatchObject({ ok: false, errorCode: "ERR_VIP_DAILY_UNAVAILABLE" });
      expect(nextDay.ok).toBe(true);
      expect(nextDay.data?.assetSnapshot.inventory).toEqual([
        { itemId: "item_refine_stone", amount: 10, bindRule: "bound" },
      ]);
    });
  });
});
