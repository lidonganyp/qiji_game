import { describe, it, expect } from "vitest";
import {
  getNextTutorialStep,
  isTutorialComplete,
  getUnlockedFeatures,
  isFeatureUnlocked,
  isNewbieProtected,
  getNewbieRefineSuccessBonus,
  getNewbieDropQualityBoost,
  getNextActivityChest,
  getMaxDailyActivityPoints,
  evaluateRedDots,
  aggregateRedDots,
  calculateMailExpiry,
  getMailMaxCapacity,
  getMailAttachmentMaxCount,
  getLeaderboardUpdateInterval,
} from "../shared/domain/retention.js";
import { FakeRetentionCloudFunction } from "../server/cloudfunctions/retention/index.js";
import { InMemoryAssetStore } from "../server/runtime/inMemoryAssetStore.js";

describe("retention domain", () => {
  describe("tutorial system", () => {
    it("returns first step when no steps completed", () => {
      expect(getNextTutorialStep([])).toBe("class_select");
    });

    it("returns next step after completing some", () => {
      expect(getNextTutorialStep(["class_select", "first_chop"])).toBe("first_combo");
    });

    it("returns null when all steps completed", () => {
      const allSteps = [
        "class_select",
        "first_chop",
        "first_combo",
        "first_equip",
        "first_refine",
        "power_display",
        "map_nav",
      ];
      expect(isTutorialComplete(allSteps)).toBe(true);
      expect(getNextTutorialStep(allSteps)).toBeNull();
    });

    it("isTutorialComplete returns false for partial", () => {
      expect(isTutorialComplete(["class_select"])).toBe(false);
    });
  });

  describe("progressive unlock", () => {
    it("unlocks chop and equipment at start", () => {
      const features = getUnlockedFeatures(0);
      expect(features).toContain("chop");
      expect(features).toContain("equipment");
    });

    it("unlocks refine at 3 minutes", () => {
      expect(isFeatureUnlocked("refine", 2)).toBe(false);
      expect(isFeatureUnlocked("refine", 3)).toBe(true);
    });

    it("unlocks dungeon at 30 minutes", () => {
      expect(isFeatureUnlocked("dungeon_entry", 29)).toBe(false);
      expect(isFeatureUnlocked("dungeon_entry", 30)).toBe(true);
    });

    it("unlocks all features at 30+ minutes", () => {
      const features = getUnlockedFeatures(30);
      expect(features).toContain("chop");
      expect(features).toContain("refine");
      expect(features).toContain("backpack");
      expect(features).toContain("dungeon_entry");
    });
  });

  describe("newbie protection", () => {
    it("is protected within 60 minutes", () => {
      expect(isNewbieProtected(0)).toBe(true);
      expect(isNewbieProtected(59)).toBe(true);
    });

    it("is not protected after 60 minutes", () => {
      expect(isNewbieProtected(60)).toBe(false);
    });

    it("gives refine bonus for levels up to 6", () => {
      expect(getNewbieRefineSuccessBonus(3, 30)).toBe(0.2);
      expect(getNewbieRefineSuccessBonus(6, 30)).toBe(0.2);
      expect(getNewbieRefineSuccessBonus(7, 30)).toBe(0);
    });

    it("no refine bonus outside protection", () => {
      expect(getNewbieRefineSuccessBonus(3, 60)).toBe(0);
    });

    it("gives drop quality boost for first 10 drops", () => {
      expect(getNewbieDropQualityBoost(0, 30)).toBe(1);
      expect(getNewbieDropQualityBoost(9, 30)).toBe(1);
      expect(getNewbieDropQualityBoost(10, 30)).toBe(0);
    });

    it("no drop boost outside protection", () => {
      expect(getNewbieDropQualityBoost(0, 60)).toBe(0);
    });
  });

  describe("daily activity chests", () => {
    it("returns next unclaimed chest", () => {
      const chest = getNextActivityChest(25, []);
      expect(chest).not.toBeNull();
      expect(chest!.points).toBe(20);
    });

    it("skips already claimed chests", () => {
      const chest = getNextActivityChest(55, [20]);
      expect(chest).not.toBeNull();
      expect(chest!.points).toBe(50);
    });

    it("returns null when all claimed", () => {
      const chest = getNextActivityChest(200, [20, 50, 80, 100, 150]);
      expect(chest).toBeNull();
    });

    it("max daily activity is 150", () => {
      expect(getMaxDailyActivityPoints()).toBe(150);
    });
  });

  describe("red dot system", () => {
    it("evaluates P0 red dots", () => {
      const rules = evaluateRedDots({
        backpackFull: true,
        hasExpiringMailAttachment: false,
        hasPaymentPending: false,
        hasActivityExpiring: false,
        hasHigherPowerEquip: false,
        hasDailyReward: false,
        hasOfflineIncome: false,
        qiFull: false,
        hasDungeonAttempts: false,
        hasFriendOnline: false,
        hasRankingChange: false,
        hasShopDiscount: false,
        hasAchievementProgress: false,
        guildAbyssOpen: false,
      });
      expect(rules.length).toBe(1);
      expect(rules[0].entryKey).toBe("backpack_full");
      expect(rules[0].priority).toBe("P0");
    });

    it("evaluates multiple red dots", () => {
      const rules = evaluateRedDots({
        backpackFull: false,
        hasExpiringMailAttachment: true,
        hasPaymentPending: true,
        hasActivityExpiring: false,
        hasHigherPowerEquip: true,
        hasDailyReward: true,
        hasOfflineIncome: false,
        qiFull: false,
        hasDungeonAttempts: false,
        hasFriendOnline: true,
        hasRankingChange: false,
        hasShopDiscount: false,
        hasAchievementProgress: false,
        guildAbyssOpen: false,
      });
      expect(rules.length).toBe(5);
    });

    it("returns empty for no active red dots", () => {
      const rules = evaluateRedDots({
        backpackFull: false,
        hasExpiringMailAttachment: false,
        hasPaymentPending: false,
        hasActivityExpiring: false,
        hasHigherPowerEquip: false,
        hasDailyReward: false,
        hasOfflineIncome: false,
        qiFull: false,
        hasDungeonAttempts: false,
        hasFriendOnline: false,
        hasRankingChange: false,
        hasShopDiscount: false,
        hasAchievementProgress: false,
        guildAbyssOpen: false,
      });
      expect(rules.length).toBe(0);
    });

    it("aggregates red dots correctly", () => {
      const rules = evaluateRedDots({
        backpackFull: true,
        hasExpiringMailAttachment: true,
        hasPaymentPending: false,
        hasActivityExpiring: false,
        hasHigherPowerEquip: true,
        hasDailyReward: false,
        hasOfflineIncome: false,
        qiFull: false,
        hasDungeonAttempts: false,
        hasFriendOnline: false,
        hasRankingChange: false,
        hasShopDiscount: false,
        hasAchievementProgress: false,
        guildAbyssOpen: false,
      });
      const aggregated = aggregateRedDots(rules);
      expect(aggregated.length).toBe(3);
    });
  });

  describe("mail system", () => {
    it("payment mail expires in 30 days", () => {
      const sentAt = 1000;
      const expiry = calculateMailExpiry("payment", sentAt);
      expect(expiry - sentAt).toBe(30 * 24 * 60 * 60 * 1000);
    });

    it("compensation mail expires in 14 days", () => {
      const sentAt = 1000;
      const expiry = calculateMailExpiry("compensation", sentAt);
      expect(expiry - sentAt).toBe(14 * 24 * 60 * 60 * 1000);
    });

    it("normal mail expires in 7 days", () => {
      const sentAt = 1000;
      const expiry = calculateMailExpiry("normal", sentAt);
      expect(expiry - sentAt).toBe(7 * 24 * 60 * 60 * 1000);
    });

    it("mail capacity increases with VIP", () => {
      expect(getMailMaxCapacity(0)).toBe(100);
      expect(getMailMaxCapacity(5)).toBe(150);
      expect(getMailMaxCapacity(20)).toBe(200);
    });

    it("max 8 attachments per mail", () => {
      expect(getMailAttachmentMaxCount()).toBe(8);
    });
  });

  describe("leaderboard", () => {
    it("realtime leaderboard updates every 5 seconds", () => {
      expect(getLeaderboardUpdateInterval("power")).toBe(5000);
    });

    it("daily leaderboard updates every 24 hours", () => {
      expect(getLeaderboardUpdateInterval("wealth")).toBe(24 * 60 * 60 * 1000);
    });

    it("weekly leaderboard updates every 7 days", () => {
      expect(getLeaderboardUpdateInterval("guild")).toBe(7 * 24 * 60 * 60 * 1000);
    });

    it("unknown type defaults to 60 seconds", () => {
      expect(getLeaderboardUpdateInterval("unknown")).toBe(60000);
    });
  });
});

describe("FakeRetentionCloudFunction", () => {
  const meta = {
    requestId: "retention-cloud-001",
    roleId: "role_retention_cloud_001",
    configVersion: "2026.05.03.001",
    timestamp: 1777800000000,
    nonce: "retention",
  };

  it("applies tutorial rewards to the asset ledger idempotently", () => {
    const assetStore = new InMemoryAssetStore();
    const retention = new FakeRetentionCloudFunction(assetStore);

    const first = retention.tutorialComplete({ meta, stepId: "class_select" });
    const second = retention.tutorialComplete({ meta, stepId: "class_select" });

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(first.data?.assetApplied).toBe(true);
    expect(second.data).toEqual(first.data);
    expect(assetStore.getSnapshot(meta.roleId).ledger).toHaveLength(1);
  });
});
