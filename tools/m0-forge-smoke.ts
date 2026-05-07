import { FakeForgeCloudFunction } from "../server/cloudfunctions/forge/index.js";
import type { ApiRequestMeta } from "../shared/types/api.types.js";
import { loadConfigRecords } from "./config-pub/load-records.js";

const records = loadConfigRecords("config-data/json");
const forgeFunction = new FakeForgeCloudFunction(records);
const meta: ApiRequestMeta = {
  requestId: "m0-smoke-001",
  roleId: "role_m0_001",
  configVersion: "2026.05.03.001",
  // Fixed M0 smoke timestamp keeps the fake cloudfunction output reproducible.
  timestamp: 1777800000000,
  nonce: "m0-smoke",
};

const enter = forgeFunction.enter({ meta, stageId: "forge_stage_001" });
assertOk(enter.ok, "forge enter failed");

const choose = forgeFunction.choose({
  meta,
  runId: enter.data!.runId,
  timedOut: true,
});
assertOk(choose.ok, "forge choose failed");

const complete = forgeFunction.complete({
  meta,
  runId: enter.data!.runId,
});
assertOk(complete.ok, "forge complete failed");

console.log(
  JSON.stringify(
    {
      runId: complete.data!.runId,
      stageId: complete.data!.stageId,
      choiceId: complete.data!.choiceId,
      rewards: complete.data!.rewards,
      eventNames: complete.data!.eventNames,
    },
    null,
    2,
  ),
);

function assertOk(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}
