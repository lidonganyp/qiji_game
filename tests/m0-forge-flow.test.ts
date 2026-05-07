import { describe, expect, it } from "vitest";
import { LocalForgeAdapter } from "../client/src/dev-api/localForgeAdapter.js";
import { FakeForgeCloudFunction } from "../server/cloudfunctions/forge/index.js";
import type { ApiRequestMeta } from "../shared/types/api.types.js";
import type {
  ConfigRecord,
  DropGroupConfig,
  ForgeChoiceConfig,
} from "../shared/types/config.types.js";
import { deterministicUnit } from "../shared/domain/random.js";
import { loadConfigRecords } from "../tools/config-pub/load-records.js";

const meta: ApiRequestMeta = {
  requestId: "test-run-001",
  roleId: "role_test_001",
  configVersion: "2026.05.03.001",
  timestamp: 1777800000000,
  nonce: "test",
};

describe("M0 local forge adapter flow", () => {
  it("runs enter -> choose -> complete through the fake cloudfunction", () => {
    const adapter = new LocalForgeAdapter(
      new FakeForgeCloudFunction(loadConfigRecords("config-data/json")),
    );

    const enter = adapter.enter({ meta, stageId: "forge_stage_001" });
    expect(enter.ok).toBe(true);
    expect(enter.data?.choices).toHaveLength(3);
    expect(enter.data?.recommendedChoiceId).toBe("forge_choice_thunder_001");

    const choose = adapter.choose({
      meta,
      runId: enter.data!.runId,
      choiceId: "forge_choice_drop_001",
    });
    expect(choose).toMatchObject({
      ok: true,
      data: {
        choiceId: "forge_choice_drop_001",
        source: "manual",
      },
    });

    const complete = adapter.complete({ meta, runId: enter.data!.runId });
    expect(complete.ok).toBe(true);
    expect(complete.data?.choiceId).toBe("forge_choice_drop_001");
    expect(complete.data?.rewards.length).toBe(1);
    expect(complete.data?.assetApplied).toBe(true);
    expect(complete.data?.assetSnapshot.ledger).toHaveLength(1);
    expect(complete.data?.eventNames).toEqual([
      "forge_run_enter",
      "forge_choice",
      "forge_run_complete",
    ]);
  });

  it("recommends the highest-weight choice instead of the first array entry", () => {
    const records = moveForgeChoiceToFront(
      loadConfigRecords("config-data/json"),
      "forge_choice_drop_001",
    );
    const adapter = new LocalForgeAdapter(new FakeForgeCloudFunction(records));

    const enter = adapter.enter({ meta, stageId: "forge_stage_001" });

    expect(enter.ok).toBe(true);
    expect(enter.data?.choices[0]?.choiceId).toBe("forge_choice_drop_001");
    expect(enter.data?.recommendedChoiceId).toBe("forge_choice_thunder_001");
    expect(
      enter.data?.choices.find((choice) => choice.choiceId === "forge_choice_thunder_001")
        ?.recommended,
    ).toBe(true);
  });

  it("uses the configured reward amount range deterministically", () => {
    const records = forceSingleLingshiDrop(loadConfigRecords("config-data/json"));
    const adapter = new LocalForgeAdapter(new FakeForgeCloudFunction(records));

    const enter = adapter.enter({ meta, stageId: "forge_stage_001" });
    expect(enter.ok).toBe(true);

    const choose = adapter.choose({
      meta,
      runId: enter.data!.runId,
      choiceId: "forge_choice_drop_001",
    });
    expect(choose.ok).toBe(true);

    const complete = adapter.complete({ meta, runId: enter.data!.runId });
    const amountSeed = `${enter.data!.runId}:forge_choice_drop_001:amount`;
    const expectedAmount = 20 + Math.floor(deterministicUnit(amountSeed) * 21);

    expect(complete.ok).toBe(true);
    expect(complete.data?.rewards).toEqual([
      {
        itemId: "item_lingshi",
        amount: expectedAmount,
        bindRule: "bound",
      },
    ]);
    expect(expectedAmount).toBeGreaterThan(20);
    expect(complete.data?.assetSnapshot.balances.item_lingshi).toBe(expectedAmount);
  });

  it("keeps forge complete idempotent for asset grants", () => {
    const records = forceSingleLingshiDrop(loadConfigRecords("config-data/json"));
    const adapter = new LocalForgeAdapter(new FakeForgeCloudFunction(records));

    const enter = adapter.enter({ meta, stageId: "forge_stage_001" });
    expect(enter.ok).toBe(true);

    const firstComplete = adapter.complete({ meta, runId: enter.data!.runId });
    const secondComplete = adapter.complete({ meta, runId: enter.data!.runId });

    expect(firstComplete.ok).toBe(true);
    expect(secondComplete.ok).toBe(true);
    expect(firstComplete.data?.assetApplied).toBe(true);
    expect(secondComplete.data?.assetApplied).toBe(false);
    expect(secondComplete.data?.assetSnapshot.balances.item_lingshi).toBe(
      firstComplete.data?.rewards[0]?.amount,
    );
    expect(secondComplete.data?.assetSnapshot.ledger).toHaveLength(1);
  });

  it("does not allow changing choice after completion", () => {
    const adapter = new LocalForgeAdapter(
      new FakeForgeCloudFunction(loadConfigRecords("config-data/json")),
    );
    const enter = adapter.enter({
      meta: { ...meta, requestId: "test-run-completed-choice" },
      stageId: "forge_stage_001",
    });
    expect(enter.ok).toBe(true);

    const firstComplete = adapter.complete({ meta, runId: enter.data!.runId });
    const lateChoose = adapter.choose({
      meta,
      runId: enter.data!.runId,
      choiceId: "forge_choice_drop_001",
    });
    const secondComplete = adapter.complete({ meta, runId: enter.data!.runId });

    expect(firstComplete.ok).toBe(true);
    expect(lateChoose).toMatchObject({ ok: false, errorCode: "ERR_FORGE_RUN_COMPLETED" });
    expect(secondComplete.ok).toBe(true);
    expect(secondComplete.data?.choiceId).toBe(firstComplete.data?.choiceId);
    expect(secondComplete.data?.rewards).toEqual(firstComplete.data?.rewards);
  });
});

function moveForgeChoiceToFront(records: ConfigRecord[], choiceId: string): ConfigRecord[] {
  const target = records.find(
    (record): record is ForgeChoiceConfig =>
      record.table === "forge_choice_config" && record.choiceId === choiceId,
  );

  if (!target) {
    throw new Error(`missing forge choice ${choiceId}`);
  }

  return [target, ...records.filter((record) => record !== target)];
}

function forceSingleLingshiDrop(records: ConfigRecord[]): ConfigRecord[] {
  return records.map((record) => {
    if (!isDropGroupConfig(record) || record.dropGroupId !== "drop_forge_stage_001") {
      return record;
    }

    return {
      ...record,
      entries: [
        {
          itemId: "item_lingshi",
          weight: 1,
          minAmount: 20,
          maxAmount: 40,
          bindRule: "bound",
        },
      ],
    } satisfies DropGroupConfig;
  });
}

function isDropGroupConfig(record: ConfigRecord): record is DropGroupConfig {
  return record.table === "drop_group_config";
}
