import type {
  DailyTaskDefinition,
  DailyTaskProgress,
  DailyTaskState,
  ActivityReward,
  OfflineGainState,
} from "../types/daily.types.js";

export const DAILY_TASK_DEFINITIONS: DailyTaskDefinition[] = [
  {
    taskId: "daily_chop_100",
    category: "combat",
    name: "砍伐百次",
    descriptionKey: "daily.chop_100",
    targetCount: 100,
    rewardExp: 500,
    rewardGold: 1000,
    rewardItems: [],
    activityPoints: 10,
    resetAt: "daily",
  },
  {
    taskId: "daily_chop_300",
    category: "combat",
    name: "砍伐三百",
    descriptionKey: "daily.chop_300",
    targetCount: 300,
    rewardExp: 1200,
    rewardGold: 2500,
    rewardItems: [],
    activityPoints: 20,
    resetAt: "daily",
  },
  {
    taskId: "daily_combo_50",
    category: "combat",
    name: "连击达人",
    descriptionKey: "daily.combo_50",
    targetCount: 50,
    rewardExp: 800,
    rewardGold: 1500,
    rewardItems: [],
    activityPoints: 15,
    resetAt: "daily",
  },
  {
    taskId: "daily_dungeon_1",
    category: "dungeon",
    name: "副本挑战",
    descriptionKey: "daily.dungeon_1",
    targetCount: 1,
    rewardExp: 1000,
    rewardGold: 2000,
    rewardItems: [{ itemId: "dungeon_key_01", amount: 1 }],
    activityPoints: 20,
    resetAt: "daily",
  },
  {
    taskId: "daily_dungeon_3",
    category: "dungeon",
    name: "副本达人",
    descriptionKey: "daily.dungeon_3",
    targetCount: 3,
    rewardExp: 2500,
    rewardGold: 5000,
    rewardItems: [{ itemId: "dungeon_key_02", amount: 1 }],
    activityPoints: 30,
    resetAt: "daily",
  },
  {
    taskId: "daily_refine_5",
    category: "equipment",
    name: "淬炼五次",
    descriptionKey: "daily.refine_5",
    targetCount: 5,
    rewardExp: 600,
    rewardGold: 1200,
    rewardItems: [{ itemId: "item_refine_stone", amount: 3 }],
    activityPoints: 10,
    resetAt: "daily",
  },
  {
    taskId: "daily_forge_1",
    category: "equipment",
    name: "锻造装备",
    descriptionKey: "daily.forge_1",
    targetCount: 1,
    rewardExp: 400,
    rewardGold: 800,
    rewardItems: [{ itemId: "forge_hammer_01", amount: 1 }],
    activityPoints: 10,
    resetAt: "daily",
  },
  {
    taskId: "daily_chat_3",
    category: "social",
    name: "世界聊天",
    descriptionKey: "daily.chat_3",
    targetCount: 3,
    rewardExp: 300,
    rewardGold: 500,
    rewardItems: [],
    activityPoints: 5,
    resetAt: "daily",
  },
  {
    taskId: "daily_boss_1",
    category: "combat",
    name: "世界BOSS",
    descriptionKey: "daily.boss_1",
    targetCount: 1,
    rewardExp: 1500,
    rewardGold: 3000,
    rewardItems: [{ itemId: "boss_token_01", amount: 1 }],
    activityPoints: 25,
    resetAt: "daily",
  },
  {
    taskId: "weekly_dungeon_10",
    category: "dungeon",
    name: "副本周常",
    descriptionKey: "weekly.dungeon_10",
    targetCount: 10,
    rewardExp: 5000,
    rewardGold: 10000,
    rewardItems: [{ itemId: "dungeon_key_03", amount: 2 }],
    activityPoints: 50,
    resetAt: "weekly",
  },
  {
    taskId: "weekly_boss_5",
    category: "combat",
    name: "BOSS周常",
    descriptionKey: "weekly.boss_5",
    targetCount: 5,
    rewardExp: 4000,
    rewardGold: 8000,
    rewardItems: [{ itemId: "boss_token_02", amount: 2 }],
    activityPoints: 40,
    resetAt: "weekly",
  },
];

export const ACTIVITY_REWARDS: ActivityReward[] = [
  { pointsRequired: 30, rewards: [{ itemId: "gold_pouch_01", amount: 1 }], claimed: false },
  { pointsRequired: 60, rewards: [{ itemId: "item_refine_stone", amount: 5 }], claimed: false },
  { pointsRequired: 100, rewards: [{ itemId: "dungeon_key_03", amount: 1 }], claimed: false },
  { pointsRequired: 150, rewards: [{ itemId: "boss_token_03", amount: 1 }], claimed: false },
  { pointsRequired: 200, rewards: [{ itemId: "legendary_chest_01", amount: 1 }], claimed: false },
];

export function createDailyTaskState(nowMs: number = 0): DailyTaskState {
  const tasks: DailyTaskProgress[] = DAILY_TASK_DEFINITIONS.map((def) => ({
    taskId: def.taskId,
    currentCount: 0,
    targetCount: def.targetCount,
    claimed: false,
  }));

  return {
    tasks,
    activityPoints: 0,
    lastResetAt: nowMs,
  };
}

export function createOfflineGainState(nowMs: number = 0): OfflineGainState {
  return {
    lastOnlineAt: nowMs,
    maxOfflineHours: 12,
    efficiencyRate: 0.5,
  };
}

export function updateTaskProgress(
  state: DailyTaskState,
  taskId: string,
  increment: number,
): { state: DailyTaskState; completed: boolean } {
  if (!Number.isInteger(increment) || increment <= 0) {
    return { state, completed: false };
  }

  const taskIndex = state.tasks.findIndex((t) => t.taskId === taskId);
  if (taskIndex === -1) return { state, completed: false };

  const task = state.tasks[taskIndex];
  if (task.claimed) return { state, completed: false };

  const newCount = Math.min(task.currentCount + increment, task.targetCount);
  const completed = newCount >= task.targetCount && task.currentCount < task.targetCount;

  const newTasks = [...state.tasks];
  newTasks[taskIndex] = { ...task, currentCount: newCount };

  return { state: { ...state, tasks: newTasks }, completed };
}

export function claimTaskReward(
  state: DailyTaskState,
  taskId: string,
): { state: DailyTaskState; definition: DailyTaskDefinition | null } {
  const taskIndex = state.tasks.findIndex((t) => t.taskId === taskId);
  if (taskIndex === -1) return { state, definition: null };

  const task = state.tasks[taskIndex];
  if (task.claimed || task.currentCount < task.targetCount) return { state, definition: null };

  const def = DAILY_TASK_DEFINITIONS.find((d) => d.taskId === taskId);
  if (!def) return { state, definition: null };

  const newTasks = [...state.tasks];
  newTasks[taskIndex] = { ...task, claimed: true };

  const newPoints = state.activityPoints + def.activityPoints;

  return {
    state: { ...state, tasks: newTasks, activityPoints: newPoints },
    definition: def,
  };
}

export function resetDailyTasks(state: DailyTaskState, nowMs: number): DailyTaskState {
  const lastReset = new Date(state.lastResetAt);
  const now = new Date(nowMs);

  const isNewDay =
    lastReset.getDate() !== now.getDate() ||
    lastReset.getMonth() !== now.getMonth() ||
    lastReset.getFullYear() !== now.getFullYear();

  if (!isNewDay) return state;

  const tasks: DailyTaskProgress[] = DAILY_TASK_DEFINITIONS.filter(
    (def) => def.resetAt === "daily",
  ).map((def) => ({
    taskId: def.taskId,
    currentCount: 0,
    targetCount: def.targetCount,
    claimed: false,
  }));

  const weeklyTasks = state.tasks.filter((t) => {
    const def = DAILY_TASK_DEFINITIONS.find((d) => d.taskId === t.taskId);
    return def?.resetAt === "weekly";
  });

  return {
    tasks: [...tasks, ...weeklyTasks],
    activityPoints: 0,
    lastResetAt: nowMs,
  };
}

export function calcOfflineGains(
  offlineState: OfflineGainState,
  nowMs: number,
  expPerHour: number,
  goldPerHour: number,
): { expGained: number; goldGained: number; offlineSec: number } {
  const offlineMs = Math.max(0, nowMs - offlineState.lastOnlineAt);
  const maxOfflineMs = offlineState.maxOfflineHours * 3600 * 1000;
  const effectiveMs = Math.min(offlineMs, maxOfflineMs);
  const effectiveHours = effectiveMs / (3600 * 1000);

  const expGained = Math.floor(expPerHour * effectiveHours * offlineState.efficiencyRate);
  const goldGained = Math.floor(goldPerHour * effectiveHours * offlineState.efficiencyRate);

  return {
    expGained,
    goldGained,
    offlineSec: Math.floor(effectiveMs / 1000),
  };
}
