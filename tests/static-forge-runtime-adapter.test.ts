import { describe, expect, it } from "vitest";
import { StaticForgeRuntimeAdapter } from "../client/src/api/staticForgeRuntimeAdapter.js";
import { ForgePrototypeVm } from "../client/src/store/forgePrototypeVm.js";
import type { ApiRequestMeta } from "../shared/types/api.types.js";

describe("StaticForgeRuntimeAdapter", () => {
  it("drives the Cocos runtime panel through the shared ForgePrototypeVm", () => {
    const vm = new ForgePrototypeVm(new StaticForgeRuntimeAdapter(), metaFactory);

    expect(vm.enter("forge_stage_001")).toMatchObject({
      status: "entered",
      recommendedChoiceId: "forge_choice_thunder_001"
    });

    expect(vm.choose()).toMatchObject({
      status: "chosen",
      selectedChoiceId: "forge_choice_thunder_001"
    });

    const completed = vm.complete();
    expect(completed.status).toBe("completed");
    expect(completed.rewards).toEqual([
      { itemId: "item_lingshi", amount: 32, bindRule: "bound" }
    ]);
    expect(completed.eventNames).toContain("forge_run_complete");
  });
});

function metaFactory(): ApiRequestMeta {
  return {
    requestId: "static-runtime-test-001",
    roleId: "role_static_runtime_001",
    configVersion: "2026.05.03.001",
    timestamp: 1777800000000,
    nonce: "static-runtime"
  };
}
