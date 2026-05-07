import { describe, expect, it } from "vitest";
import {
  createDailyTaskState,
  createOfflineGainState,
  updateTaskProgress,
  claimTaskReward,
  resetDailyTasks,
  calcOfflineGains,
} from "../shared/domain/daily.js";
import { FakeDailyCloudFunction } from "../server/cloudfunctions/daily/index.js";
import { InMemoryAssetStore } from "../server/runtime/inMemoryAssetStore.js";

describe("shared/domain daily", () => {
  describe("createDailyTaskState", () => {
    it("creates tasks from definitions", () => {
      const state = createDailyTaskState();
      expect(state.tasks.length).toBeGreaterThan(0);
      expect(state.activityPoints).toBe(0);
    });

    it("all tasks start unclaimed", () => {
      const state = createDailyTaskState();
      for (const task of state.tasks) {
        expect(task.claimed).toBe(false);
        expect(task.currentCount).toBe(0);
      }
    });
  });

  describe("updateTaskProgress", () => {
    it("increments task count", () => {
      const state = createDailyTaskState();
      const result = updateTaskProgress(state, "daily_chop_100", 50);
      const task = result.state.tasks.find((t) => t.taskId === "daily_chop_100")!;
      expect(task.currentCount).toBe(50);
    });

    it("reports completed when target reached", () => {
      const state = createDailyTaskState();
      const result = updateTaskProgress(state, "daily_chop_100", 100);
      expect(result.completed).toBe(true);
    });

    it("does not exceed target count", () => {
      const state = createDailyTaskState();
      const result = updateTaskProgress(state, "daily_chop_100", 200);
      const task = result.state.tasks.find((t) => t.taskId === "daily_chop_100")!;
      expect(task.currentCount).toBe(100);
    });

    it("ignores claimed tasks", () => {
      const state = createDailyTaskState();
      const completed = updateTaskProgress(state, "daily_chop_100", 100);
      const claimed = claimTaskReward(completed.state, "daily_chop_100");
      const result = updateTaskProgress(claimed.state, "daily_chop_100", 50);
      expect(result.completed).toBe(false);
    });

    it("returns unchanged for unknown task", () => {
      const state = createDailyTaskState();
      const result = updateTaskProgress(state, "unknown_task", 10);
      expect(result.completed).toBe(false);
    });

    it("ignores non-positive increments", () => {
      const state = createDailyTaskState();
      const result = updateTaskProgress(state, "daily_chop_100", -10);
      const task = result.state.tasks.find((t) => t.taskId === "daily_chop_100")!;

      expect(task.currentCount).toBe(0);
      expect(result.completed).toBe(false);
    });
  });

  describe("claimTaskReward", () => {
    it("claims completed task", () => {
      const state = createDailyTaskState();
      const completed = updateTaskProgress(state, "daily_chop_100", 100);
      const result = claimTaskReward(completed.state, "daily_chop_100");

      expect(result.definition).not.toBeNull();
      expect(result.state.activityPoints).toBe(10);
      const task = result.state.tasks.find((t) => t.taskId === "daily_chop_100")!;
      expect(task.claimed).toBe(true);
    });

    it("rejects incomplete task", () => {
      const state = createDailyTaskState();
      const result = claimTaskReward(state, "daily_chop_100");
      expect(result.definition).toBeNull();
    });

    it("rejects already claimed task", () => {
      const state = createDailyTaskState();
      const completed = updateTaskProgress(state, "daily_chop_100", 100);
      const first = claimTaskReward(completed.state, "daily_chop_100");
      const second = claimTaskReward(first.state, "daily_chop_100");
      expect(second.definition).toBeNull();
    });
  });

  describe("resetDailyTasks", () => {
    it("resets on new day", () => {
      const state = createDailyTaskState();
      const completed = updateTaskProgress(state, "daily_chop_100", 100);
      const claimed = claimTaskReward(completed.state, "daily_chop_100");

      const nextDay = state.lastResetAt + 86400000;
      const reset = resetDailyTasks(claimed.state, nextDay);

      const task = reset.tasks.find((t) => t.taskId === "daily_chop_100")!;
      expect(task.currentCount).toBe(0);
      expect(task.claimed).toBe(false);
      expect(reset.activityPoints).toBe(0);
    });

    it("does not reset same day", () => {
      const state = createDailyTaskState();
      const completed = updateTaskProgress(state, "daily_chop_100", 100);
      const reset = resetDailyTasks(completed.state, state.lastResetAt + 1000);

      const task = reset.tasks.find((t) => t.taskId === "daily_chop_100")!;
      expect(task.currentCount).toBe(100);
    });
  });

  describe("calcOfflineGains", () => {
    it("calculates gains based on offline time", () => {
      const offline = createOfflineGainState();
      const now = offline.lastOnlineAt + 3600000;
      const result = calcOfflineGains(offline, now, 1000, 500);

      expect(result.expGained).toBeGreaterThan(0);
      expect(result.goldGained).toBeGreaterThan(0);
      expect(result.offlineSec).toBe(3600);
    });

    it("caps at max offline hours", () => {
      const offline = createOfflineGainState();
      const now = offline.lastOnlineAt + 24 * 3600000;
      const result = calcOfflineGains(offline, now, 1000, 500);

      expect(result.offlineSec).toBe(12 * 3600);
    });

    it("applies efficiency rate", () => {
      const offline = createOfflineGainState();
      offline.efficiencyRate = 0.5;
      const now = offline.lastOnlineAt + 3600000;
      const result = calcOfflineGains(offline, now, 1000, 500);

      expect(result.expGained).toBe(500);
      expect(result.goldGained).toBe(250);
    });
  });

  describe("FakeDailyCloudFunction", () => {
    const meta = {
      requestId: "daily-update-001",
      roleId: "role_daily_cloud_001",
      configVersion: "2026.05.03.001",
      timestamp: 1777800000000,
      nonce: "daily",
    };

    it("rejects invalid task increments", () => {
      const daily = new FakeDailyCloudFunction();

      expect(daily.updateTask({ meta, taskId: "daily_chop_100", increment: -1 })).toMatchObject({
        ok: false,
        errorCode: "ERR_INVALID_TASK_INCREMENT",
      });
    });

    it("keeps repeated task updates idempotent", () => {
      const daily = new FakeDailyCloudFunction();

      const first = daily.updateTask({ meta, taskId: "daily_chop_100", increment: 20 });
      const second = daily.updateTask({ meta, taskId: "daily_chop_100", increment: 20 });

      expect(first).toEqual(second);
      expect(first.data?.task.currentCount).toBe(20);
      expect(second.data?.task.currentCount).toBe(20);
    });

    it("rejects conflicting task update idempotency keys", () => {
      const daily = new FakeDailyCloudFunction();
      expect(daily.updateTask({ meta, taskId: "daily_chop_100", increment: 20 }).ok).toBe(true);

      expect(daily.updateTask({ meta, taskId: "daily_chat_3", increment: 1 })).toMatchObject({
        ok: false,
        errorCode: "ERR_DAILY_IDEMPOTENCY_CONFLICT",
      });
    });

    it("applies claimed task item rewards to the asset ledger idempotently", () => {
      const assetStore = new InMemoryAssetStore();
      const daily = new FakeDailyCloudFunction(assetStore);
      const claimMeta = { ...meta, requestId: "daily-claim-reward" };
      expect(daily.updateTask({ meta, taskId: "daily_refine_5", increment: 5 }).ok).toBe(true);

      const first = daily.claimTask({ meta: claimMeta, taskId: "daily_refine_5" });
      const second = daily.claimTask({ meta: claimMeta, taskId: "daily_refine_5" });

      expect(first.ok).toBe(true);
      expect(second.ok).toBe(true);
      expect(first.data?.assetApplied).toBe(true);
      expect(second.data?.assetApplied).toBe(true);
      expect(first.data?.assetSnapshot.inventory).toEqual([
        { itemId: "item_refine_stone", amount: 3, bindRule: "bound" },
      ]);
      expect(second.data?.assetSnapshot.ledger).toHaveLength(1);
      expect(assetStore.getSnapshot(meta.roleId).ledger).toHaveLength(1);
    });
  });
});
