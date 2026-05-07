import { describe, it, expect, vi } from "vitest";
import { calculateDungeonScore, calculateBloodShadowGrade } from "../shared/domain/dungeon.js";

vi.mock("wx-server-sdk", () => ({
  default: {
    init: vi.fn(),
    DYNAMIC_CURRENT_ENV: "test-env",
    getWXContext: () => ({ OPENID: "openid_test", APPID: "appid_test", UNIONID: "unionid_test" }),
    database: () => ({
      command: {
        gte: (value: unknown) => value,
        in: (value: unknown) => value,
      },
      collection: () => ({}),
    }),
  },
}));

import { FakeDungeonCloudFunction } from "../server/cloudfunctions/dungeon/index.js";
import type { DungeonLayer, DungeonGrade } from "../shared/types/dungeon.types.js";
import type { ApiRequestMeta } from "../shared/types/api.types.js";

const meta: ApiRequestMeta = {
  requestId: "dungeon-test-001",
  roleId: "role_dungeon_001",
  configVersion: "2026.05.03.001",
  timestamp: 1777800000000,
  nonce: "dungeon",
};

describe("dungeon domain", () => {
  describe("calculateDungeonScore", () => {
    it("gives S grade for perfect run", () => {
      const result = calculateDungeonScore({
        timeElapsedSec: 60,
        maxTimeSec: 480,
        deaths: 0,
        comboPeak: 60,
        comboThreshold: 50,
        layer: "VII",
      });
      expect(result.grade).toBe("S");
      expect(result.score).toBeGreaterThanOrEqual(90);
    });

    it("gives C grade for poor run", () => {
      const result = calculateDungeonScore({
        timeElapsedSec: 470,
        maxTimeSec: 480,
        deaths: 5,
        comboPeak: 5,
        comboThreshold: 50,
        layer: "I",
      });
      expect(result.grade).toBe("C");
    });

    it("applies death penalty", () => {
      const noDeath = calculateDungeonScore({
        timeElapsedSec: 100,
        maxTimeSec: 480,
        deaths: 0,
        comboPeak: 30,
        comboThreshold: 50,
        layer: "III",
      });
      const withDeath = calculateDungeonScore({
        timeElapsedSec: 100,
        maxTimeSec: 480,
        deaths: 3,
        comboPeak: 30,
        comboThreshold: 50,
        layer: "III",
      });
      expect(noDeath.score).toBeGreaterThan(withDeath.score);
      expect(noDeath.breakdown.deathPenalty).toBe(0);
      expect(withDeath.breakdown.deathPenalty).toBe(30);
    });

    it("applies layer bonus", () => {
      const layer1 = calculateDungeonScore({
        timeElapsedSec: 100,
        maxTimeSec: 480,
        deaths: 0,
        comboPeak: 30,
        comboThreshold: 50,
        layer: "I",
      });
      const layer7 = calculateDungeonScore({
        timeElapsedSec: 100,
        maxTimeSec: 480,
        deaths: 0,
        comboPeak: 30,
        comboThreshold: 50,
        layer: "VII",
      });
      expect(layer7.breakdown.layerBonus).toBeGreaterThan(layer1.breakdown.layerBonus);
    });

    it("calculates time score based on ratio", () => {
      const fast = calculateDungeonScore({
        timeElapsedSec: 48,
        maxTimeSec: 480,
        deaths: 0,
        comboPeak: 0,
        comboThreshold: 50,
        layer: "I",
      });
      const slow = calculateDungeonScore({
        timeElapsedSec: 432,
        maxTimeSec: 480,
        deaths: 0,
        comboPeak: 0,
        comboThreshold: 50,
        layer: "I",
      });
      expect(fast.breakdown.timeScore).toBeGreaterThan(slow.breakdown.timeScore);
    });

    it("calculates combo score", () => {
      const highCombo = calculateDungeonScore({
        timeElapsedSec: 100,
        maxTimeSec: 480,
        deaths: 0,
        comboPeak: 50,
        comboThreshold: 50,
        layer: "I",
      });
      const lowCombo = calculateDungeonScore({
        timeElapsedSec: 100,
        maxTimeSec: 480,
        deaths: 0,
        comboPeak: 10,
        comboThreshold: 50,
        layer: "I",
      });
      expect(highCombo.breakdown.comboScore).toBeGreaterThan(lowCombo.breakdown.comboScore);
    });

    it("score never goes below 0", () => {
      const result = calculateDungeonScore({
        timeElapsedSec: 480,
        maxTimeSec: 480,
        deaths: 10,
        comboPeak: 0,
        comboThreshold: 50,
        layer: "I",
      });
      expect(result.score).toBeGreaterThanOrEqual(0);
    });

    it("all layers have defined bonuses", () => {
      const layers: DungeonLayer[] = ["I", "II", "III", "IV", "V", "VI", "VII"];
      for (const layer of layers) {
        const result = calculateDungeonScore({
          timeElapsedSec: 100,
          maxTimeSec: 480,
          deaths: 0,
          comboPeak: 25,
          comboThreshold: 50,
          layer,
        });
        expect(result.breakdown.layerBonus).toBeGreaterThanOrEqual(0);
      }
    });
  });

  describe("FakeDungeonCloudFunction", () => {
    it("grants dungeon rewards through the asset ledger idempotently", () => {
      const dungeon = new FakeDungeonCloudFunction();
      const entered = dungeon.enter({ meta, dungeonType: "blood_shadow", layer: "VII" });
      expect(entered.ok).toBe(true);

      dungeon.action({
        meta: { ...meta, requestId: "dungeon-action-001", timestamp: meta.timestamp + 10000 },
        runId: entered.data!.runId,
        action: "combo",
      });
      const first = dungeon.complete({
        meta: { ...meta, requestId: "dungeon-complete-001", timestamp: meta.timestamp + 20000 },
        runId: entered.data!.runId,
      });
      const second = dungeon.complete({
        meta: { ...meta, requestId: "dungeon-complete-002", timestamp: meta.timestamp + 30000 },
        runId: entered.data!.runId,
      });

      expect(first.ok).toBe(true);
      expect(first.data?.assetApplied).toBe(true);
      expect(first.data?.ledgerEntries[0]).toMatchObject({ source: "dungeon" });
      expect(second.ok).toBe(true);
      expect(second.data).toEqual(first.data);
      expect(second.data?.assetSnapshot.ledger).toHaveLength(first.data!.ledgerEntries.length);
    });
  });

  describe("calculateBloodShadowGrade", () => {
    const rules = [
      { grade: "S" as DungeonGrade, timeThresholdSec: 180, maxDeaths: 0, minComboPeak: 50 },
      { grade: "A" as DungeonGrade, timeThresholdSec: 300, maxDeaths: 1, minComboPeak: 30 },
      { grade: "B" as DungeonGrade, timeThresholdSec: 420, maxDeaths: 2, minComboPeak: 10 },
      { grade: "C" as DungeonGrade, timeThresholdSec: 480, maxDeaths: 99, minComboPeak: 0 },
    ];

    it("gives S grade for fast, no death, high combo", () => {
      const grade = calculateBloodShadowGrade(
        { timeElapsedSec: 150, deaths: 0, comboPeak: 60 },
        rules,
      );
      expect(grade).toBe("S");
    });

    it("gives A grade for decent run", () => {
      const grade = calculateBloodShadowGrade(
        { timeElapsedSec: 250, deaths: 1, comboPeak: 35 },
        rules,
      );
      expect(grade).toBe("A");
    });

    it("gives C grade for slow run", () => {
      const grade = calculateBloodShadowGrade(
        { timeElapsedSec: 460, deaths: 3, comboPeak: 5 },
        rules,
      );
      expect(grade).toBe("C");
    });
  });
});
