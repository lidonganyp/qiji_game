import { describe, expect, it } from "vitest";
import { LocalForgeAdapter } from "../client/src/dev-api/localForgeAdapter.js";
import { ForgePrototypeVm } from "../client/src/store/forgePrototypeVm.js";
import { FakeForgeCloudFunction } from "../server/cloudfunctions/forge/index.js";
import type { ApiRequestMeta } from "../shared/types/api.types.js";
import { loadConfigRecords } from "../tools/config-pub/load-records.js";

describe("ForgePrototypeVm", () => {
  it("keeps a Cocos-ready state flow for the M0 forge prototype", () => {
    const vm = new ForgePrototypeVm(
      new LocalForgeAdapter(new FakeForgeCloudFunction(loadConfigRecords("config-data/json"))),
      metaFactory,
    );

    const entered = vm.enter("forge_stage_001");
    expect(entered.status).toBe("entered");
    expect(entered.stageNo).toBe(1);
    expect(entered.choices).toHaveLength(3);

    const chosen = vm.choose("forge_choice_refine_001");
    expect(chosen.status).toBe("chosen");
    expect(chosen.selectedChoiceId).toBe("forge_choice_refine_001");

    const completed = vm.complete();
    expect(completed.status).toBe("completed");
    expect(completed.rewards).toHaveLength(1);
    expect(completed.eventNames).toContain("forge_run_complete");
  });
});

function metaFactory(): ApiRequestMeta {
  return {
    requestId: `vm-test-${Date.now()}`,
    roleId: "role_vm_test_001",
    configVersion: "2026.05.03.001",
    timestamp: 1777800000000,
    nonce: "vm-test",
  };
}
