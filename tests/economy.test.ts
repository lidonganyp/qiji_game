import { describe, expect, it } from "vitest";
import {
  DEFAULT_ECONOMY_STOCK,
  buildEconomySimulationInput,
  simulateEconomy,
} from "../shared/domain/economy.js";
import { getProduct } from "../shared/domain/payment.js";
import { claimDailyRefineStones, createVipState } from "../shared/domain/vip.js";
import {
  ACHIEVEMENT_DEFINITIONS,
  BATTLE_PASS_LEVELS,
  CHECK_IN_REWARDS,
} from "../shared/domain/achieve.js";
import { ACTIVITY_REWARDS, DAILY_TASK_DEFINITIONS } from "../shared/domain/daily.js";
import { createEquipmentInstance, createPlayerAssetState } from "../shared/domain/assets.js";
import { decomposeEquipmentItems } from "../shared/domain/equipment.js";
import { loadConfigRecords } from "../tools/config-pub/load-records.js";

const records = loadConfigRecords("config-data/json");

describe("economy simulation", () => {
  it("passes the 7 day baseline without red warnings", () => {
    const report = simulateEconomy(buildEconomySimulationInput(records, { days: 7 }));

    expect(report.days).toBe(7);
    expect(report.summary.redWarningCount).toBe(0);
    expect(report.summary.maxLingshiGrowthRate).toBeLessThanOrEqual(0.08);
    expect(report.summary.maxRefineStoneGrowthRate).toBeLessThanOrEqual(0.06);
    expect(report.summary.maxOrangeNewPerDau).toBeLessThanOrEqual(0.25);
    expect(report.status).toBe("pass");
  });

  it("passes the 30 day baseline and keeps unbound xianyu tied to recharge", () => {
    const report = simulateEconomy(buildEconomySimulationInput(records, { days: 30 }));

    expect(report.days).toBe(30);
    expect(report.summary.redWarningCount).toBe(0);
    expect(report.daily.every((day) => day.xianyuNonRechargeDelta === 0)).toBe(true);
    expect(report.summary.totalTradeTaxRecycled).toBeGreaterThan(0);
    expect(report.status).toBe("pass");
  });

  it("fails fast when material stock growth enters the red zone", () => {
    const input = buildEconomySimulationInput(records, {
      days: 1,
      initialStock: { ...DEFAULT_ECONOMY_STOCK, refineStone: 1_000 },
    });
    input.rates.forgeRefineStonePerRun = 50;

    const report = simulateEconomy(input);

    expect(report.status).toBe("fail");
    expect(report.daily[0].warnings).toContainEqual(
      expect.objectContaining({
        metric: "refine_stone",
        level: "red",
      }),
    );
    expect(report.recommendations.some((item) => item.includes("refine stone"))).toBe(true);
  });

  it("uses the same refine stone item id as the configured refine costs", () => {
    const refineItemIds = records
      .filter((record) => record.table === "refine_config")
      .flatMap((record) => (Array.isArray(record.costItems) ? record.costItems : []))
      .map((item) =>
        typeof item === "object" && item !== null
          ? (item as { itemId?: unknown }).itemId
          : undefined,
      );

    expect(new Set(refineItemIds)).toEqual(new Set(["item_refine_stone"]));
  });

  it("keeps all core refine stone reward sources on the configured item id", () => {
    const rewardSources = [
      ...DAILY_TASK_DEFINITIONS.flatMap((definition) => definition.rewardItems),
      ...ACTIVITY_REWARDS.flatMap((reward) => reward.rewards),
      ...ACHIEVEMENT_DEFINITIONS.flatMap((definition) =>
        definition.tiers.flatMap((tier) => tier.rewards),
      ),
      ...CHECK_IN_REWARDS.flatMap((reward) => reward.rewards),
      ...BATTLE_PASS_LEVELS.flatMap((level) => [...level.freeRewards, ...level.premiumRewards]),
      ...claimDailyRefineStones({ ...createVipState(), vipLevel: 4 }).rewards,
      ...(getProduct("product_1")?.rewards ?? []),
      ...decomposeOrangeEquipmentRewards(),
    ];

    const oldRefineStoneIds = rewardSources
      .map((reward) => reward.itemId)
      .filter((itemId) => /^refine_stone(_\d+)?$/.test(itemId));

    expect(oldRefineStoneIds).toEqual([]);
    expect(rewardSources.some((reward) => reward.itemId === "item_refine_stone")).toBe(true);
  });
});

function decomposeOrangeEquipmentRewards() {
  const state = createPlayerAssetState("role_economy_equipment");
  state.equipment = [
    createEquipmentInstance({
      equipId: "equip_economy_orange",
      tierId: "equip_tier_001",
      slot: "main_weapon",
      quality: "orange",
      levelReq: 1,
      bindRule: "bound",
    }),
  ];

  const result = decomposeEquipmentItems(
    state,
    ["equip_economy_orange"],
    "economy:decompose",
    1777800000000,
  );
  return result?.rewards ?? [];
}
