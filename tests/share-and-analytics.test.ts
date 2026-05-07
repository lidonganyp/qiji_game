import { describe, expect, it } from "vitest";
import { FakeShareCloudFunction } from "../server/cloudfunctions/share/index.js";
import { AnalyticsCollector } from "../server/runtime/analyticsCollector.js";
import type { ApiRequestMeta } from "../shared/types/api.types.js";
import { loadConfigRecords } from "../tools/config-pub/load-records.js";

const meta: ApiRequestMeta = {
  requestId: "share-test-001",
  roleId: "role_share_001",
  configVersion: "2026.05.03.001",
  timestamp: 1777800000000,
  nonce: "share",
};

describe("MVP share card generation", () => {
  it("generates a static equipment share card from config text", () => {
    const share = new FakeShareCloudFunction(loadConfigRecords("config-data/json"));

    const result = share.generate({
      meta,
      templateId: "share_equipment_mvp_001",
      targetId: "equip_test_001",
      params: {
        roleName: "玄铁客",
        quality: "橙色",
        buildName: "暴击流",
        powerGain: 1280,
      },
    });

    expect(result.ok).toBe(true);
    expect(result.data).toMatchObject({
      templateId: "share_equipment_mvp_001",
      shareType: "equipment",
      title: "玄铁客 打出了 橙色 装备",
      body: "暴击流 标签已激活，战力 +1280",
    });
    expect(result.data?.allowedChannels).toEqual(["wechat_session", "save_image"]);
  });

  it("rejects banned share terms", () => {
    const share = new FakeShareCloudFunction(loadConfigRecords("config-data/json"));

    const result = share.generate({
      meta: { ...meta, requestId: "share-test-002" },
      templateId: "share_equipment_mvp_001",
      targetId: "equip_test_002",
      params: {
        roleName: "正版玩家",
        quality: "橙色",
        buildName: "暴击流",
        powerGain: 1280,
      },
    });

    expect(result).toMatchObject({
      ok: false,
      errorCode: "ERR_SHARE_CONTENT_INVALID",
    });
  });
});

describe("MVP analytics collector", () => {
  it("deduplicates events by eventId", () => {
    const collector = new AnalyticsCollector();
    const request = {
      meta,
      eventId: "evt-share-001",
      eventName: "share_card" as const,
      params: {
        templateId: "share_equipment_mvp_001",
        sent: false,
      },
    };

    const first = collector.track(request);
    const second = collector.track(request);

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(first.data?.accepted).toBe(true);
    expect(second.data?.accepted).toBe(false);
    expect(collector.list()).toHaveLength(1);
  });
});
