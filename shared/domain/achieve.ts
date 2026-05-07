import type {
  AchievementDefinition,
  AchievementProgress,
  AchievementState,
  CheckInState,
  CheckInDay,
  CheckInReward,
  BattlePassState,
  BattlePassLevel,
  BattlePassType,
} from "../types/achieve.types.js";

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  {
    achievementId: "ach_total_chops",
    category: "combat",
    name: "砍伐大师",
    descriptionKey: "ach.total_chops",
    tiers: [
      {
        tier: 1,
        targetValue: 1000,
        rewards: [{ itemId: "gold_pouch_01", amount: 1 }],
        titleReward: "初学乍练",
      },
      {
        tier: 2,
        targetValue: 10000,
        rewards: [{ itemId: "gold_pouch_02", amount: 1 }],
        titleReward: "砍伐能手",
      },
      {
        tier: 3,
        targetValue: 100000,
        rewards: [{ itemId: "gold_pouch_03", amount: 1 }],
        titleReward: "砍伐大师",
      },
      {
        tier: 4,
        targetValue: 1000000,
        rewards: [{ itemId: "legendary_chest_01", amount: 1 }],
        titleReward: "伐木天尊",
      },
    ],
    isHidden: false,
  },
  {
    achievementId: "ach_max_combo",
    category: "combat",
    name: "连击至尊",
    descriptionKey: "ach.max_combo",
    tiers: [
      {
        tier: 1,
        targetValue: 50,
        rewards: [{ itemId: "item_refine_stone", amount: 5 }],
        titleReward: "连击新手",
      },
      {
        tier: 2,
        targetValue: 100,
        rewards: [{ itemId: "item_refine_stone", amount: 5 }],
        titleReward: "连击达人",
      },
      {
        tier: 3,
        targetValue: 200,
        rewards: [{ itemId: "item_refine_stone", amount: 5 }],
        titleReward: "连击至尊",
      },
    ],
    isHidden: false,
  },
  {
    achievementId: "ach_dungeon_clears",
    category: "exploration",
    name: "副本征服者",
    descriptionKey: "ach.dungeon_clears",
    tiers: [
      { tier: 1, targetValue: 10, rewards: [{ itemId: "dungeon_key_01", amount: 3 }] },
      { tier: 2, targetValue: 50, rewards: [{ itemId: "dungeon_key_02", amount: 3 }] },
      { tier: 3, targetValue: 200, rewards: [{ itemId: "dungeon_key_03", amount: 3 }] },
    ],
    isHidden: false,
  },
  {
    achievementId: "ach_boss_kills",
    category: "combat",
    name: "BOSS猎手",
    descriptionKey: "ach.boss_kills",
    tiers: [
      { tier: 1, targetValue: 5, rewards: [{ itemId: "boss_token_01", amount: 2 }] },
      { tier: 2, targetValue: 25, rewards: [{ itemId: "boss_token_02", amount: 2 }] },
      { tier: 3, targetValue: 100, rewards: [{ itemId: "boss_token_03", amount: 2 }] },
    ],
    isHidden: false,
  },
  {
    achievementId: "ach_rebirth_count",
    category: "milestone",
    name: "转生之路",
    descriptionKey: "ach.rebirth_count",
    tiers: [
      {
        tier: 1,
        targetValue: 1,
        rewards: [{ itemId: "rebirth_pill_01", amount: 3 }],
        titleReward: "筑基修士",
      },
      {
        tier: 2,
        targetValue: 2,
        rewards: [{ itemId: "rebirth_pill_02", amount: 3 }],
        titleReward: "金丹真人",
      },
      {
        tier: 3,
        targetValue: 3,
        rewards: [{ itemId: "rebirth_pill_03", amount: 3 }],
        titleReward: "元婴老祖",
      },
      {
        tier: 4,
        targetValue: 4,
        rewards: [{ itemId: "legendary_chest_02", amount: 1 }],
        titleReward: "化神天尊",
      },
    ],
    isHidden: false,
  },
  {
    achievementId: "ach_guild_join",
    category: "social",
    name: "宗门弟子",
    descriptionKey: "ach.guild_join",
    tiers: [
      {
        tier: 1,
        targetValue: 1,
        rewards: [{ itemId: "gold_pouch_01", amount: 2 }],
        titleReward: "宗门弟子",
      },
    ],
    isHidden: false,
  },
  {
    achievementId: "ach_secret_boss",
    category: "hidden",
    name: "???",
    descriptionKey: "ach.secret_boss",
    tiers: [
      {
        tier: 1,
        targetValue: 1,
        rewards: [{ itemId: "legendary_chest_03", amount: 1 }],
        titleReward: "秘境探索者",
      },
    ],
    isHidden: true,
  },
];

export const CHECK_IN_REWARDS: CheckInReward[] = [
  { day: 1, rewards: [{ itemId: "gold_pouch_01", amount: 1 }], isSpecial: false },
  { day: 2, rewards: [{ itemId: "item_refine_stone", amount: 3 }], isSpecial: false },
  { day: 3, rewards: [{ itemId: "dungeon_key_01", amount: 1 }], isSpecial: false },
  { day: 4, rewards: [{ itemId: "gold_pouch_02", amount: 1 }], isSpecial: false },
  { day: 5, rewards: [{ itemId: "item_refine_stone", amount: 3 }], isSpecial: false },
  { day: 6, rewards: [{ itemId: "boss_token_01", amount: 1 }], isSpecial: false },
  { day: 7, rewards: [{ itemId: "legendary_chest_01", amount: 1 }], isSpecial: true },
];

export const BATTLE_PASS_LEVELS: BattlePassLevel[] = Array.from({ length: 50 }, (_, i) => {
  const level = i + 1;
  const expRequired = 100 + i * 20;
  return {
    level,
    expRequired,
    freeRewards:
      level % 5 === 0
        ? [{ itemId: "gold_pouch_02", amount: 1 }]
        : [{ itemId: "gold_pouch_01", amount: 1 }],
    premiumRewards:
      level % 10 === 0
        ? [{ itemId: "legendary_chest_01", amount: 1 }]
        : level % 5 === 0
          ? [{ itemId: "item_refine_stone", amount: 3 }]
          : [{ itemId: "item_refine_stone", amount: 2 }],
  };
});

export function createAchievementState(): AchievementState {
  const achievements: AchievementProgress[] = ACHIEVEMENT_DEFINITIONS.map((def) => ({
    achievementId: def.achievementId,
    currentValue: 0,
    completedTiers: [],
    maxTier: def.tiers.length,
  }));

  return { achievements, totalPoints: 0 };
}

export function createCheckInState(nowMs: number = 0): CheckInState {
  return {
    currentDay: 1,
    checkedInDays: [],
    lastCheckInAt: 0,
    cycleStartAt: nowMs,
  };
}

export function createBattlePassState(seasonId: string): BattlePassState {
  return {
    currentLevel: 1,
    currentExp: 0,
    hasPremium: false,
    claimedFreeLevels: [],
    claimedPremiumLevels: [],
    seasonId,
  };
}

export function updateAchievement(
  state: AchievementState,
  achievementId: string,
  increment: number,
): { state: AchievementState; newlyCompletedTiers: number[] } {
  if (!Number.isInteger(increment) || increment <= 0) {
    return { state, newlyCompletedTiers: [] };
  }

  return updateAchievementValue(state, achievementId, increment, "increment");
}

export function setAchievementProgress(
  state: AchievementState,
  achievementId: string,
  value: number,
): { state: AchievementState; newlyCompletedTiers: number[] } {
  return updateAchievementValue(state, achievementId, value, "max");
}

function updateAchievementValue(
  state: AchievementState,
  achievementId: string,
  value: number,
  mode: "increment" | "max",
): { state: AchievementState; newlyCompletedTiers: number[] } {
  const idx = state.achievements.findIndex((a) => a.achievementId === achievementId);
  if (idx === -1) return { state, newlyCompletedTiers: [] };

  const achievement = state.achievements[idx];
  const def = ACHIEVEMENT_DEFINITIONS.find((d) => d.achievementId === achievementId);
  if (!def) return { state, newlyCompletedTiers: [] };

  const newValue =
    mode === "increment"
      ? achievement.currentValue + value
      : Math.max(achievement.currentValue, value);
  const newlyCompletedTiers: number[] = [];

  for (const tier of def.tiers) {
    if (!achievement.completedTiers.includes(tier.tier) && newValue >= tier.targetValue) {
      newlyCompletedTiers.push(tier.tier);
    }
  }

  const newAchievements = [...state.achievements];
  newAchievements[idx] = {
    ...achievement,
    currentValue: newValue,
    completedTiers: [...new Set([...achievement.completedTiers, ...newlyCompletedTiers])],
  };

  return {
    state: {
      ...state,
      achievements: newAchievements,
      totalPoints: state.totalPoints + newlyCompletedTiers.length * 10,
    },
    newlyCompletedTiers,
  };
}

export function checkIn(
  state: CheckInState,
  nowMs: number,
): { state: CheckInState; reward: CheckInReward | null } {
  const lastCheckIn = new Date(state.lastCheckInAt);
  const now = new Date(nowMs);

  const isNewDay =
    lastCheckIn.getDate() !== now.getDate() ||
    lastCheckIn.getMonth() !== now.getMonth() ||
    lastCheckIn.getFullYear() !== now.getFullYear();

  if (!isNewDay && state.lastCheckInAt > 0) {
    return { state, reward: null };
  }

  const nextDay = (state.currentDay <= 7 ? state.currentDay : 1) as CheckInDay;
  const reward = CHECK_IN_REWARDS.find((r) => r.day === nextDay) ?? null;

  const newState: CheckInState = {
    currentDay: nextDay >= 7 ? 1 : ((nextDay + 1) as CheckInDay),
    checkedInDays: [...state.checkedInDays, nextDay],
    lastCheckInAt: nowMs,
    cycleStartAt: nextDay === 1 ? nowMs : state.cycleStartAt,
  };

  return { state: newState, reward };
}

export function addBattlePassExp(
  state: BattlePassState,
  exp: number,
): { state: BattlePassState; newUnlocks: BattlePassLevel[] } {
  if (!Number.isInteger(exp) || exp <= 0) {
    return { state, newUnlocks: [] };
  }

  let currentExp = state.currentExp + exp;
  let currentLevel = state.currentLevel;
  const newUnlocks: BattlePassLevel[] = [];

  while (currentLevel <= BATTLE_PASS_LEVELS.length) {
    const levelDef = BATTLE_PASS_LEVELS[currentLevel - 1];
    if (currentExp >= levelDef.expRequired) {
      currentExp -= levelDef.expRequired;
      currentLevel += 1;
      newUnlocks.push(levelDef);
    } else {
      break;
    }
  }

  return {
    state: {
      ...state,
      currentLevel: Math.min(currentLevel, BATTLE_PASS_LEVELS.length),
      currentExp,
    },
    newUnlocks,
  };
}

export function claimBattlePassReward(
  state: BattlePassState,
  level: number,
  passType: BattlePassType,
): { state: BattlePassState; rewards: { itemId: string; amount: number }[] } {
  const levelDef = BATTLE_PASS_LEVELS[level - 1];
  if (!levelDef || level > state.currentLevel) {
    return { state, rewards: [] };
  }

  if (passType === "free") {
    if (state.claimedFreeLevels.includes(level)) return { state, rewards: [] };
    return {
      state: { ...state, claimedFreeLevels: [...state.claimedFreeLevels, level] },
      rewards: levelDef.freeRewards,
    };
  }

  if (!state.hasPremium) return { state, rewards: [] };
  if (state.claimedPremiumLevels.includes(level)) return { state, rewards: [] };

  return {
    state: { ...state, claimedPremiumLevels: [...state.claimedPremiumLevels, level] },
    rewards: levelDef.premiumRewards,
  };
}
