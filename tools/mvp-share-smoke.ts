import { FakeShareCloudFunction } from "../server/cloudfunctions/share/index.js";
import { AnalyticsCollector } from "../server/runtime/analyticsCollector.js";
import type { ApiRequestMeta } from "../shared/types/api.types.js";
import { loadConfigRecords } from "./config-pub/load-records.js";

const meta: ApiRequestMeta = {
  requestId: "mvp-share-smoke-001",
  roleId: "role_mvp_share_001",
  configVersion: "2026.05.03.001",
  // Fixed MVP smoke timestamp keeps share-card output reproducible.
  timestamp: 1777800000000,
  nonce: "mvp-share",
};

const share = new FakeShareCloudFunction(loadConfigRecords("config-data/json"));
const generated = share.generate({
  meta,
  templateId: "share_equipment_mvp_001",
  targetId: "equip_mvp_001",
  params: {
    roleName: "玄铁客",
    quality: "橙色",
    buildName: "火雨流",
    powerGain: 1280,
  },
});
assertOk(generated.ok, "share generate failed");

const analytics = new AnalyticsCollector();
const tracked = analytics.track({
  meta,
  eventId: "evt-mvp-share-smoke-001",
  eventName: "share_card",
  params: {
    templateId: generated.data!.templateId,
    sent: false,
  },
});
assertOk(tracked.ok, "share analytics failed");

console.log(
  JSON.stringify(
    {
      shareId: generated.data!.shareId,
      title: generated.data!.title,
      body: generated.data!.body,
      allowedChannels: generated.data!.allowedChannels,
      analyticsAccepted: tracked.data!.accepted,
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
