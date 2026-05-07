import { describe, expect, it } from "vitest";
import type { ConfigRecord } from "../shared/types/config.types.js";
import { loadConfigRecords } from "../tools/config-pub/load-records.js";

describe("P0 equipment build config", () => {
  it("defines crit, leech, fire rain, and counter build tags with text and affix references", () => {
    const records = loadConfigRecords("config-data/json");
    const builds = records.filter((record) => record.table === "equipment_build_config");

    expect(builds.map((record) => record.buildType).sort()).toEqual([
      "counter",
      "crit",
      "fire_rain",
      "leech",
    ]);

    for (const build of builds) {
      expect(hasRecord(records, "text_config", "textKey", build.buildNameKey)).toBe(true);
      expect(hasRecord(records, "text_config", "textKey", build.shareTagKey)).toBe(true);

      const requiredAffixes = build.requiredAffixes as unknown[];
      expect(Array.isArray(requiredAffixes)).toBe(true);
      expect(requiredAffixes.length).toBeGreaterThanOrEqual(1);
      for (const affixId of requiredAffixes) {
        expect(hasRecord(records, "equipment_affix_config", "affixId", affixId)).toBe(true);
      }
    }
  });
});

function hasRecord(records: ConfigRecord[], table: string, key: string, value: unknown): boolean {
  return records.some((record) => record.table === table && record[key] === value);
}
