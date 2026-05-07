import type { ConfigRecord, DropGroupConfig, RefineConfig } from "../types/config.types.js";

export type EconomyMetric =
  | "lingshi"
  | "refine_stone"
  | "orange_equipment"
  | "xianyu_unbound"
  | "build_drop_impact";
export type EconomyWarningLevel = "green" | "yellow" | "red";
export type EconomyStatus = "pass" | "conditional_pass" | "fail";

export interface EconomyPlayerSegment {
  segmentId: string;
  playerCount: number;
  dailyRetention: number;
  forgeRunsPerDay: number;
  chopActionsPerDay: number;
  dungeonRunsPerDay: number;
  refineAttemptsPerDay: number;
  tradeTransactionsPerDay: number;
  activeLingshiPerDay: number;
  paidXianyuPerDay: number;
}

export interface EconomyStock {
  lingshi: number;
  refineStone: number;
  orangeEquipment: number;
  xianyuUnbound: number;
}

export interface EconomyRates {
  forgeLingshiPerRun: number;
  forgeRefineStonePerRun: number;
  dungeonRefineStonePerRun: number;
  monsterOrangeDropRatePerHundredChops: number;
  dungeonOrangeFragmentsPerRun: number;
  refineStoneCostPerAttempt: number;
  lingshiSinkRate: number;
  lingshiRefineCostPerAttempt: number;
  orangeRecycleRate: number;
  refineStoneFromOrangeDecompose: number;
  tradeAveragePrice: number;
  tradeTaxRate: number;
  listingFeeRate: number;
  shopXianyuSinkRate: number;
  buildDropImpactRate: number;
}

export interface EconomySimulationInput {
  days: number;
  segments: readonly EconomyPlayerSegment[];
  initialStock: EconomyStock;
  rates: EconomyRates;
  configVersion: string;
  assumptions: string[];
}

export interface EconomyWarning {
  metric: EconomyMetric;
  level: EconomyWarningLevel;
  value: number;
  threshold: string;
  message: string;
}

export interface EconomyDailySnapshot {
  day: number;
  activePlayers: number;
  production: EconomyStock;
  consumption: EconomyStock;
  net: EconomyStock;
  stock: EconomyStock;
  growthRates: Pick<EconomyStock, "lingshi" | "refineStone" | "orangeEquipment">;
  orangeNewPerDau: number;
  xianyuNonRechargeDelta: number;
  tradeTaxRecycled: number;
  warnings: EconomyWarning[];
}

export interface EconomySimulationReport {
  status: EconomyStatus;
  days: number;
  configVersion: string;
  assumptions: string[];
  daily: EconomyDailySnapshot[];
  summary: {
    maxLingshiGrowthRate: number;
    maxRefineStoneGrowthRate: number;
    maxOrangeEquipmentGrowthRate: number;
    maxOrangeNewPerDau: number;
    maxBuildDropImpactRate: number;
    totalTradeTaxRecycled: number;
    redWarningCount: number;
    yellowWarningCount: number;
  };
  recommendations: string[];
}

export const DEFAULT_ECONOMY_SEGMENTS: readonly EconomyPlayerSegment[] = [
  {
    segmentId: "newbie_light",
    playerCount: 400,
    dailyRetention: 0.98,
    forgeRunsPerDay: 3,
    chopActionsPerDay: 300,
    dungeonRunsPerDay: 0.5,
    refineAttemptsPerDay: 0.4,
    tradeTransactionsPerDay: 0,
    activeLingshiPerDay: 130,
    paidXianyuPerDay: 0,
  },
  {
    segmentId: "active_regular",
    playerCount: 350,
    dailyRetention: 0.995,
    forgeRunsPerDay: 8,
    chopActionsPerDay: 900,
    dungeonRunsPerDay: 2,
    refineAttemptsPerDay: 1.5,
    tradeTransactionsPerDay: 0.02,
    activeLingshiPerDay: 170,
    paidXianyuPerDay: 0,
  },
  {
    segmentId: "monthly_card",
    playerCount: 180,
    dailyRetention: 1,
    forgeRunsPerDay: 15,
    chopActionsPerDay: 1500,
    dungeonRunsPerDay: 3,
    refineAttemptsPerDay: 3,
    tradeTransactionsPerDay: 0.08,
    activeLingshiPerDay: 220,
    paidXianyuPerDay: 20,
  },
  {
    segmentId: "mid_spender",
    playerCount: 60,
    dailyRetention: 1,
    forgeRunsPerDay: 25,
    chopActionsPerDay: 2400,
    dungeonRunsPerDay: 4,
    refineAttemptsPerDay: 6,
    tradeTransactionsPerDay: 0.4,
    activeLingshiPerDay: 280,
    paidXianyuPerDay: 80,
  },
  {
    segmentId: "whale_core",
    playerCount: 10,
    dailyRetention: 1,
    forgeRunsPerDay: 35,
    chopActionsPerDay: 3600,
    dungeonRunsPerDay: 5,
    refineAttemptsPerDay: 10,
    tradeTransactionsPerDay: 1.5,
    activeLingshiPerDay: 380,
    paidXianyuPerDay: 600,
  },
];

export const DEFAULT_ECONOMY_STOCK: EconomyStock = {
  lingshi: 5_000_000,
  refineStone: 400_000,
  orangeEquipment: 10_000,
  xianyuUnbound: 200_000,
};

export function buildEconomySimulationInput(
  records: readonly ConfigRecord[],
  options: Partial<Pick<EconomySimulationInput, "days" | "segments" | "initialStock">> = {},
): EconomySimulationInput {
  const assumptions: string[] = [
    "DAU baseline follows docs/04 economy model player segments.",
    "Monster equipment rolls are normalized per 100 chop actions to match economy model units.",
    "Unbound xianyu only enters through paid recharge in this simulation.",
  ];
  const forgeLingshiPerRun =
    expectedDropAmount(records, "drop_forge_stage_001", "item_lingshi") ?? 0;
  const configuredForgeRefineStone = expectedDropAmount(
    records,
    "drop_forge_stage_001",
    "item_refine_stone",
  );
  const forgeRefineStonePerRun = configuredForgeRefineStone ?? 2.2;
  if (configuredForgeRefineStone === undefined) {
    assumptions.push(
      "drop_forge_stage_001 has no item_refine_stone entry; using docs/04 baseline 1-4 stones per forge run, expected 2.2.",
    );
  }

  return {
    days: options.days ?? 30,
    segments: options.segments ?? DEFAULT_ECONOMY_SEGMENTS,
    initialStock: options.initialStock ?? DEFAULT_ECONOMY_STOCK,
    configVersion: findConfigVersion(records),
    assumptions,
    rates: {
      forgeLingshiPerRun,
      forgeRefineStonePerRun,
      dungeonRefineStonePerRun: 6,
      monsterOrangeDropRatePerHundredChops: averageMonsterOrangeRate(records),
      dungeonOrangeFragmentsPerRun: 0.08,
      refineStoneCostPerAttempt: expectedRefineStoneCost(records),
      lingshiSinkRate: 0.65,
      lingshiRefineCostPerAttempt: 10,
      orangeRecycleRate: 0.4,
      refineStoneFromOrangeDecompose: 30,
      tradeAveragePrice: 800,
      tradeTaxRate: 0.05,
      listingFeeRate: 0.01,
      shopXianyuSinkRate: 0.35,
      buildDropImpactRate: maxBuildDropImpact(records),
    },
  };
}

export function simulateEconomy(input: EconomySimulationInput): EconomySimulationReport {
  let stock = cloneStock(input.initialStock);
  const daily: EconomyDailySnapshot[] = [];

  for (let day = 1; day <= input.days; day += 1) {
    const totals = aggregateSegmentActivity(input.segments, day);
    const activePlayers = Math.max(totals.activePlayers, 1);
    const orangeFromChops =
      (totals.chopActions / 100) * input.rates.monsterOrangeDropRatePerHundredChops;
    const orangeFromDungeons =
      (totals.dungeonRuns * input.rates.dungeonOrangeFragmentsPerRun) / 100;
    const orangeCreated = orangeFromChops + orangeFromDungeons;
    const orangeRecycled = orangeCreated * input.rates.orangeRecycleRate;
    const tradeGross = totals.tradeTransactions * input.rates.tradeAveragePrice;
    const tradeTax = tradeGross * input.rates.tradeTaxRate;
    const listingFee = tradeGross * input.rates.listingFeeRate;

    const production: EconomyStock = {
      lingshi: totals.forgeRuns * input.rates.forgeLingshiPerRun + totals.activeLingshi,
      refineStone:
        totals.forgeRuns * input.rates.forgeRefineStonePerRun +
        totals.dungeonRuns * input.rates.dungeonRefineStonePerRun +
        orangeRecycled * input.rates.refineStoneFromOrangeDecompose,
      orangeEquipment: orangeCreated,
      xianyuUnbound: totals.paidXianyu,
    };
    const consumption: EconomyStock = {
      lingshi:
        production.lingshi * input.rates.lingshiSinkRate +
        totals.refineAttempts * input.rates.lingshiRefineCostPerAttempt +
        listingFee,
      refineStone: totals.refineAttempts * input.rates.refineStoneCostPerAttempt,
      orangeEquipment: orangeRecycled,
      xianyuUnbound:
        tradeTax + listingFee + production.xianyuUnbound * input.rates.shopXianyuSinkRate,
    };
    const net = subtractStock(production, consumption);
    const previous = stock;
    stock = addStock(stock, net);

    const growthRates = {
      lingshi: growthRate(net.lingshi, previous.lingshi),
      refineStone: growthRate(net.refineStone, previous.refineStone),
      orangeEquipment: growthRate(net.orangeEquipment, previous.orangeEquipment),
    };
    const xianyuNonRechargeDelta = 0;
    const orangeNewPerDau = orangeCreated / activePlayers;
    const warnings = evaluateWarnings({
      growthRates,
      orangeNewPerDau,
      xianyuNonRechargeDelta,
      buildDropImpactRate: input.rates.buildDropImpactRate,
    });

    daily.push({
      day,
      activePlayers,
      production,
      consumption,
      net,
      stock,
      growthRates,
      orangeNewPerDau,
      xianyuNonRechargeDelta,
      tradeTaxRecycled: tradeTax,
      warnings,
    });
  }

  const allWarnings = daily.flatMap((day) => day.warnings);
  const redWarningCount = allWarnings.filter((warning) => warning.level === "red").length;
  const yellowWarningCount = allWarnings.filter((warning) => warning.level === "yellow").length;
  const summary = {
    maxLingshiGrowthRate: maxOf(daily.map((day) => day.growthRates.lingshi)),
    maxRefineStoneGrowthRate: maxOf(daily.map((day) => day.growthRates.refineStone)),
    maxOrangeEquipmentGrowthRate: maxOf(daily.map((day) => day.growthRates.orangeEquipment)),
    maxOrangeNewPerDau: maxOf(daily.map((day) => day.orangeNewPerDau)),
    maxBuildDropImpactRate: input.rates.buildDropImpactRate,
    totalTradeTaxRecycled: daily.reduce((sum, day) => sum + day.tradeTaxRecycled, 0),
    redWarningCount,
    yellowWarningCount,
  };

  return {
    status: redWarningCount > 0 ? "fail" : yellowWarningCount > 0 ? "conditional_pass" : "pass",
    days: input.days,
    configVersion: input.configVersion,
    assumptions: [...input.assumptions],
    daily,
    summary,
    recommendations: buildRecommendations(allWarnings),
  };
}

function aggregateSegmentActivity(segments: readonly EconomyPlayerSegment[], day: number) {
  return segments.reduce(
    (totals, segment) => {
      const activeCount = segment.playerCount * Math.pow(segment.dailyRetention, day - 1);
      totals.activePlayers += activeCount;
      totals.forgeRuns += activeCount * segment.forgeRunsPerDay;
      totals.chopActions += activeCount * segment.chopActionsPerDay;
      totals.dungeonRuns += activeCount * segment.dungeonRunsPerDay;
      totals.refineAttempts += activeCount * segment.refineAttemptsPerDay;
      totals.tradeTransactions += activeCount * segment.tradeTransactionsPerDay;
      totals.activeLingshi += activeCount * segment.activeLingshiPerDay;
      totals.paidXianyu += activeCount * segment.paidXianyuPerDay;
      return totals;
    },
    {
      activePlayers: 0,
      forgeRuns: 0,
      chopActions: 0,
      dungeonRuns: 0,
      refineAttempts: 0,
      tradeTransactions: 0,
      activeLingshi: 0,
      paidXianyu: 0,
    },
  );
}

function evaluateWarnings(input: {
  growthRates: Pick<EconomyStock, "lingshi" | "refineStone" | "orangeEquipment">;
  orangeNewPerDau: number;
  xianyuNonRechargeDelta: number;
  buildDropImpactRate: number;
}): EconomyWarning[] {
  return [
    growthWarning("lingshi", input.growthRates.lingshi, 0.08, 0.15, "lingshi daily stock growth"),
    growthWarning(
      "refine_stone",
      input.growthRates.refineStone,
      0.06,
      0.12,
      "refine stone daily stock growth",
    ),
    growthWarning(
      "orange_equipment",
      input.orangeNewPerDau,
      0.25,
      0.5,
      "orange equipment daily new per DAU",
    ),
    growthWarning(
      "build_drop_impact",
      input.buildDropImpactRate,
      0.05,
      0.1,
      "build tag drop impact",
    ),
    {
      metric: "xianyu_unbound",
      level: input.xianyuNonRechargeDelta > 0 ? "red" : "green",
      value: input.xianyuNonRechargeDelta,
      threshold: "must be 0 outside paid recharge",
      message: "unbound xianyu non-recharge net delta",
    },
  ];
}

function growthWarning(
  metric: EconomyMetric,
  value: number,
  greenMax: number,
  yellowMax: number,
  message: string,
): EconomyWarning {
  return {
    metric,
    level: value <= greenMax ? "green" : value <= yellowMax ? "yellow" : "red",
    value,
    threshold: `green<=${greenMax}, yellow<=${yellowMax}`,
    message,
  };
}

function buildRecommendations(warnings: readonly EconomyWarning[]): string[] {
  const activeWarnings = warnings.filter((warning) => warning.level !== "green");
  if (activeWarnings.length === 0) {
    return ["No economy tuning required for the baseline simulation."];
  }

  const metrics = new Set(activeWarnings.map((warning) => warning.metric));
  const recommendations: string[] = [];
  if (metrics.has("lingshi")) {
    recommendations.push(
      "Lower daily/forge lingshi output or increase shop, storage, and refine lingshi sinks.",
    );
  }
  if (metrics.has("refine_stone")) {
    recommendations.push(
      "Lower refine stone drops or increase +10 and above refine material costs.",
    );
  }
  if (metrics.has("orange_equipment")) {
    recommendations.push(
      "Reduce orange equipment drop rates or raise decomposition/inheritance recycling pressure.",
    );
  }
  if (metrics.has("xianyu_unbound")) {
    recommendations.push(
      "Freeze non-recharge unbound xianyu sources and audit asset ledgers before release.",
    );
  }
  if (metrics.has("build_drop_impact")) {
    recommendations.push(
      "Disable build-tag economic boosts and keep build effects presentation-only until rebalanced.",
    );
  }

  return recommendations;
}

function expectedDropAmount(
  records: readonly ConfigRecord[],
  dropGroupId: string,
  itemId: string,
): number | undefined {
  const group = records.find(
    (record): record is DropGroupConfig =>
      record.table === "drop_group_config" && record.dropGroupId === dropGroupId,
  );
  if (!group) return undefined;

  const totalWeight = group.entries.reduce((sum, entry) => sum + entry.weight, 0);
  if (totalWeight <= 0) return undefined;

  let expected = 0;
  for (const entry of group.entries) {
    if (entry.itemId !== itemId) continue;
    const minAmount = entry.minAmount ?? 1;
    const maxAmount = entry.maxAmount ?? minAmount;
    expected += (entry.weight / totalWeight) * ((minAmount + maxAmount) / 2);
  }

  return expected > 0 ? expected : undefined;
}

function expectedRefineStoneCost(records: readonly ConfigRecord[]): number {
  const refineConfigs = records
    .filter((record): record is RefineConfig => record.table === "refine_config")
    .filter((config) => config.refineLevel >= 1 && config.refineLevel <= 10);
  if (refineConfigs.length === 0) return 16;

  const total = refineConfigs.reduce((sum, config) => {
    return (
      sum +
      config.costItems.reduce(
        (itemSum, item) => itemSum + (item.itemId === "item_refine_stone" ? item.amount : 0),
        0,
      )
    );
  }, 0);

  return total / refineConfigs.length;
}

function averageMonsterOrangeRate(records: readonly ConfigRecord[]): number {
  const rates = records.flatMap((record) => {
    if (record.table !== "monster_config" || !isObject(record.dropRates)) return [];
    const rate = record.dropRates.orange;
    return typeof rate === "number" && rate >= 0 ? [rate] : [];
  });

  if (rates.length === 0) return 0;
  return rates.reduce((sum, rate) => sum + rate, 0) / rates.length;
}

function maxBuildDropImpact(records: readonly ConfigRecord[]): number {
  const impacts = records.flatMap((record) => {
    if (record.table !== "equipment_build_config" || !isObject(record.riskControl)) return [];
    const value = record.riskControl.maxDropIncrease;
    return typeof value === "number" && value >= 0 ? [value] : [];
  });

  return impacts.length === 0 ? 0 : Math.max(...impacts);
}

function findConfigVersion(records: readonly ConfigRecord[]): string {
  const record = records.find((item) => typeof item.configVersion === "string");
  return typeof record?.configVersion === "string" ? record.configVersion : "unknown";
}

function addStock(left: EconomyStock, right: EconomyStock): EconomyStock {
  return {
    lingshi: left.lingshi + right.lingshi,
    refineStone: left.refineStone + right.refineStone,
    orangeEquipment: left.orangeEquipment + right.orangeEquipment,
    xianyuUnbound: left.xianyuUnbound + right.xianyuUnbound,
  };
}

function subtractStock(left: EconomyStock, right: EconomyStock): EconomyStock {
  return {
    lingshi: left.lingshi - right.lingshi,
    refineStone: left.refineStone - right.refineStone,
    orangeEquipment: left.orangeEquipment - right.orangeEquipment,
    xianyuUnbound: left.xianyuUnbound - right.xianyuUnbound,
  };
}

function cloneStock(stock: EconomyStock): EconomyStock {
  return { ...stock };
}

function growthRate(net: number, previousStock: number): number {
  if (previousStock <= 0) return net > 0 ? Number.POSITIVE_INFINITY : 0;
  return net / previousStock;
}

function maxOf(values: readonly number[]): number {
  return values.length === 0 ? 0 : Math.max(...values);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
