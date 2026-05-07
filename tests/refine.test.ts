import { describe, expect, it } from "vitest";
import { attemptRefine } from "../shared/domain/refine.js";
import { createEquipmentInstance, createPlayerAssetState } from "../shared/domain/assets.js";
import { FakeRefineCloudFunction } from "../server/cloudfunctions/refine/index.js";
import { InMemoryAssetStore } from "../server/runtime/inMemoryAssetStore.js";
import type { ApiRequestMeta } from "../shared/types/api.types.js";
import type { RefineConfig } from "../shared/types/config.types.js";
import { loadConfigRecords } from "../tools/config-pub/load-records.js";

const meta: ApiRequestMeta = {
  requestId: "refine-test-001",
  roleId: "role_refine_001",
  configVersion: "2026.05.03.001",
  timestamp: 1777800000000,
  nonce: "refine",
};

describe("MVP equipment refine", () => {
  it("consumes materials and upgrades +1 deterministically", () => {
    const state = createRefineState({ stones: 3, refineLevel: 0 });

    const result = attemptRefine({
      state,
      equipId: "equip_refine_001",
      targetLevel: 1,
      config: refineConfig({ refineLevel: 1, successRate: 1, amount: 1, failRule: "keep" }),
      operationId: "refine:unit:+1",
      seed: "unit:+1",
      createdAt: 1777800000000,
    });

    expect(result.ok).toBe(true);
    expect(result.ok && result.success).toBe(true);
    expect(result.ok && result.resolvedLevel).toBe(1);
    expect(result.ok && result.state.inventory).toEqual([
      { itemId: "item_refine_stone", amount: 2, bindRule: "bound" },
    ]);
    expect(result.ok && result.ledgerEntries[0]).toMatchObject({
      source: "refine",
      itemId: "item_refine_stone",
      amount: -1,
    });
  });

  it("does not apply the same refine operation twice", () => {
    const state = createRefineState({ stones: 3, refineLevel: 0 });
    const config = refineConfig({ refineLevel: 1, successRate: 1, amount: 1, failRule: "keep" });

    const first = attemptRefine({
      state,
      equipId: "equip_refine_001",
      targetLevel: 1,
      config,
      operationId: "refine:unit:idempotent",
      seed: "unit:idempotent",
      createdAt: 1777800000000,
    });
    expect(first.ok).toBe(true);

    const second = attemptRefine({
      state: first.ok ? first.state : state,
      equipId: "equip_refine_001",
      targetLevel: 1,
      config,
      operationId: "refine:unit:idempotent",
      seed: "unit:idempotent",
      createdAt: 1777800000001,
    });

    expect(second.ok).toBe(true);
    expect(second.ok && second.applied).toBe(false);
    expect(second.ok && second.state.inventory).toEqual([
      { itemId: "item_refine_stone", amount: 2, bindRule: "bound" },
    ]);
    expect(second.ok && second.state.ledger).toHaveLength(1);
  });

  it("rejects refine when materials are not enough", () => {
    const result = attemptRefine({
      state: createRefineState({ stones: 0, refineLevel: 0 }),
      equipId: "equip_refine_001",
      targetLevel: 1,
      config: refineConfig({ refineLevel: 1, successRate: 1, amount: 1, failRule: "keep" }),
      operationId: "refine:unit:not-enough",
      seed: "unit:not-enough",
      createdAt: 1777800000000,
    });

    expect(result).toMatchObject({ ok: false, errorCode: "ERR_ASSET_NOT_ENOUGH" });
  });

  it("downgrades on failed +10 and increases bless value", () => {
    const state = createRefineState({ stones: 100, refineLevel: 9, blessValue: 28 });
    const result = attemptRefine({
      state,
      equipId: "equip_refine_001",
      targetLevel: 10,
      config: refineConfig({
        refineLevel: 10,
        successRate: 0,
        amount: 50,
        failRule: "downgrade",
        blessRequired: 30,
      }),
      operationId: "refine:unit:+10-fail",
      seed: "unit:+10-fail",
      createdAt: 1777800000000,
    });

    expect(result.ok).toBe(true);
    expect(result.ok && result.success).toBe(false);
    expect(result.ok && result.resolvedLevel).toBe(8);
    expect(result.ok && result.resolvedBlessValue).toBe(30);
  });

  it("runs through the fake cloudfunction with config records", () => {
    const assetStore = new InMemoryAssetStore();
    assetStore.addEquipment({
      roleId: meta.roleId,
      equipment: {
        equipId: "equip_refine_cloud_001",
        tierId: "equip_tier_001",
        slot: "main_weapon",
        quality: "orange",
        levelReq: 1,
        bindRule: "bound",
        battleScore: 88,
      },
    });
    assetStore.grantRewards({
      roleId: meta.roleId,
      rewards: [{ itemId: "item_refine_stone", amount: 3, bindRule: "bound" }],
      source: "gm",
      operationId: "gm:grant-refine-stone",
      createdAt: 1777800000000,
    });

    const refine = new FakeRefineCloudFunction(loadConfigRecords("config-data/json"), assetStore);
    const result = refine.attempt({ meta, equipId: "equip_refine_cloud_001", targetLevel: 1 });
    const duplicate = refine.attempt({ meta, equipId: "equip_refine_cloud_001", targetLevel: 1 });

    expect(result.ok).toBe(true);
    expect(result.data?.success).toBe(true);
    expect(result.data?.resolvedLevel).toBe(1);
    expect(duplicate.ok).toBe(true);
    expect(duplicate.data?.applied).toBe(false);
    expect(
      duplicate.data?.assetSnapshot.ledger.filter((entry) => entry.source === "refine"),
    ).toHaveLength(1);
  });
});

function createRefineState(input: { stones: number; refineLevel: number; blessValue?: number }) {
  const state = createPlayerAssetState("role_refine_001");
  state.inventory = [
    { itemId: "item_refine_stone", amount: input.stones, bindRule: "bound" as const },
  ].filter((stack) => stack.amount > 0);
  state.equipment = [
    createEquipmentInstance({
      equipId: "equip_refine_001",
      tierId: "equip_tier_001",
      slot: "main_weapon",
      quality: "orange",
      levelReq: 1,
      bindRule: "bound",
      battleScore: 88,
    }),
  ];
  state.equipment[0]!.refineLevel = input.refineLevel;
  state.equipment[0]!.blessValue = input.blessValue ?? 0;
  return state;
}

function refineConfig(input: {
  refineLevel: number;
  successRate: number;
  amount: number;
  failRule: RefineConfig["failRule"];
  blessRequired?: number;
}): RefineConfig {
  return {
    table: "refine_config",
    id: `refine_${input.refineLevel}`,
    refineLevel: input.refineLevel,
    successRate: input.successRate,
    costItems: [{ itemId: "item_refine_stone", amount: input.amount }],
    costCurrency: {},
    failRule: input.failRule,
    blessRequired: input.blessRequired,
  };
}
