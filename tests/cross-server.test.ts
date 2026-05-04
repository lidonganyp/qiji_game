import { describe, it, expect } from "vitest";
import {
  CROSS_SERVER_CONFIG,
  getCrossServerScope,
  shouldEnableCrossServerFeature,
  generateCrossServerPlayerRef,
  validateCrossServerTrade
} from "../shared/domain/cross-server.js";
import type { CrossServerConfig, CrossServerTradeOrder } from "../shared/types/cross-server.types.js";

describe("getCrossServerScope", () => {
  const config: CrossServerConfig = CROSS_SERVER_CONFIG;

  it("returns single when days < clusterMergeThreshold", () => {
    expect(getCrossServerScope(config, 0)).toBe("single");
    expect(getCrossServerScope(config, 29)).toBe("single");
  });

  it("returns cluster when clusterMergeThreshold <= days < globalOpenDays", () => {
    expect(getCrossServerScope(config, 30)).toBe("cluster");
    expect(getCrossServerScope(config, 89)).toBe("cluster");
  });

  it("returns global when days >= globalOpenDays", () => {
    expect(getCrossServerScope(config, 90)).toBe("global");
    expect(getCrossServerScope(config, 365)).toBe("global");
  });
});

describe("shouldEnableCrossServerFeature", () => {
  it("disables all features in single phase", () => {
    expect(shouldEnableCrossServerFeature("cross_arena", 0)).toBe(false);
    expect(shouldEnableCrossServerFeature("cross_trade", 0)).toBe(false);
    expect(shouldEnableCrossServerFeature("cross_boss", 0)).toBe(false);
    expect(shouldEnableCrossServerFeature("cross_chat", 0)).toBe(false);
    expect(shouldEnableCrossServerFeature("cross_ranking", 0)).toBe(false);
    expect(shouldEnableCrossServerFeature("cross_guild_war", 0)).toBe(false);
  });

  it("enables cluster features in cluster phase", () => {
    expect(shouldEnableCrossServerFeature("cross_arena", 30)).toBe(true);
    expect(shouldEnableCrossServerFeature("cross_boss", 30)).toBe(true);
    expect(shouldEnableCrossServerFeature("cross_chat", 30)).toBe(true);
    expect(shouldEnableCrossServerFeature("cross_trade", 30)).toBe(false);
    expect(shouldEnableCrossServerFeature("cross_ranking", 30)).toBe(false);
    expect(shouldEnableCrossServerFeature("cross_guild_war", 30)).toBe(false);
  });

  it("enables all known features in global phase", () => {
    expect(shouldEnableCrossServerFeature("cross_arena", 90)).toBe(true);
    expect(shouldEnableCrossServerFeature("cross_boss", 90)).toBe(true);
    expect(shouldEnableCrossServerFeature("cross_chat", 90)).toBe(true);
    expect(shouldEnableCrossServerFeature("cross_trade", 90)).toBe(true);
    expect(shouldEnableCrossServerFeature("cross_ranking", 90)).toBe(true);
    expect(shouldEnableCrossServerFeature("cross_guild_war", 90)).toBe(true);
  });

  it("returns false for unknown feature", () => {
    expect(shouldEnableCrossServerFeature("unknown_feature", 90)).toBe(false);
  });
});

describe("generateCrossServerPlayerRef", () => {
  it("creates player ref with guild", () => {
    const ref = generateCrossServerPlayerRef("r1", "s1", "Player1", 50, 1000, "g1", "Guild1");
    expect(ref).toEqual({
      roleId: "r1",
      serverId: "s1",
      displayName: "Player1",
      level: 50,
      power: 1000,
      guildId: "g1",
      guildName: "Guild1"
    });
  });

  it("creates player ref without guild", () => {
    const ref = generateCrossServerPlayerRef("r2", "s2", "Player2", 30, 500, null, null);
    expect(ref.guildId).toBeNull();
    expect(ref.guildName).toBeNull();
  });
});

describe("validateCrossServerTrade", () => {
  const baseOrder: CrossServerTradeOrder = {
    orderId: "order_1",
    seller: generateCrossServerPlayerRef("r1", "server_a", "Seller", 50, 1000, null, null),
    itemId: "item_1",
    itemName: "Test Item",
    price: 100,
    currency: "lingshi",
    listedAt: 1000000,
    expiresAt: 2000000,
    status: "active"
  };

  it("validates a valid trade", () => {
    const result = validateCrossServerTrade(baseOrder, "server_b", 1500000);
    expect(result.valid).toBe(true);
    expect(result.reason).toBeUndefined();
  });

  it("rejects inactive order", () => {
    const result = validateCrossServerTrade(
      { ...baseOrder, status: "sold" },
      "server_b",
      1500000
    );
    expect(result.valid).toBe(false);
    expect(result.reason).toBe("order_not_active");
  });

  it("rejects expired order", () => {
    const result = validateCrossServerTrade(baseOrder, "server_b", 3000000);
    expect(result.valid).toBe(false);
    expect(result.reason).toBe("order_expired");
  });

  it("rejects same server buyer", () => {
    const result = validateCrossServerTrade(baseOrder, "server_a", 1500000);
    expect(result.valid).toBe(false);
    expect(result.reason).toBe("same_server");
  });
});
