import type {
  LeaderboardEntry,
  LeaderboardState,
  LeaderboardType,
} from "../types/leaderboard.types.js";
export type { LeaderboardEntry, LeaderboardState, LeaderboardType };

export function createLeaderboardState(type: LeaderboardType): LeaderboardState {
  return { type, entries: [], lastUpdatedAt: 0 };
}

export function getUpdateIntervalMs(type: LeaderboardType): number {
  switch (type) {
    case "power":
    case "level":
      return 0;
    case "wealth":
      return 24 * 60 * 60 * 1000;
    case "guild":
      return 7 * 24 * 60 * 60 * 1000;
  }
}

export function updateLeaderboard(
  state: LeaderboardState,
  roleId: string,
  roleName: string,
  value: number,
  guildName?: string,
  nowMs: number = 0,
): { state: LeaderboardState; newRank: number } {
  const filtered = state.entries.filter((e) => e.roleId !== roleId);

  const newEntry: LeaderboardEntry = {
    rank: 0,
    roleId,
    roleName,
    value,
    guildName,
  };

  const allEntries = [...filtered, newEntry];
  allEntries.sort((a, b) => b.value - a.value);

  const ranked = allEntries.map((e, i) => ({ ...e, rank: i + 1 }));

  const newRank = ranked.find((e) => e.roleId === roleId)?.rank ?? 0;

  return {
    state: { ...state, entries: ranked, lastUpdatedAt: nowMs },
    newRank,
  };
}

export function queryLeaderboard(
  state: LeaderboardState,
  roleId: string,
  page: number,
  pageSize: number,
): { entries: LeaderboardEntry[]; myRank: number; myValue: number; total: number; page: number } {
  const start = (page - 1) * pageSize;
  const paged = state.entries.slice(start, start + pageSize);

  const myEntry = state.entries.find((e) => e.roleId === roleId);

  return {
    entries: paged,
    myRank: myEntry?.rank ?? 0,
    myValue: myEntry?.value ?? 0,
    total: state.entries.length,
    page,
  };
}

export function getTopN(state: LeaderboardState, n: number): LeaderboardEntry[] {
  return state.entries.slice(0, n);
}

export function getLeaderboardRewards(
  type: LeaderboardType,
  rank: number,
): { itemId: string; amount: number }[] {
  if (rank > 10) return [];

  switch (type) {
    case "power":
      if (rank <= 3) return [{ itemId: "xiwei_bound", amount: 50 - (rank - 1) * 10 }];
      if (rank <= 10) return [{ itemId: "xiwei_bound", amount: 20 }];
      return [];
    case "level":
      if (rank <= 3) return [{ itemId: "exp_potion_01", amount: 3 - Math.floor(rank / 4) }];
      if (rank <= 10) return [{ itemId: "exp_potion_01", amount: 1 }];
      return [];
    case "wealth":
      if (rank <= 3) return [{ itemId: "lingshi", amount: 500 - (rank - 1) * 100 }];
      if (rank <= 10) return [{ itemId: "lingshi", amount: 200 }];
      return [];
    case "guild":
      if (rank <= 3) return [{ itemId: "guild_fund", amount: 1000 - (rank - 1) * 200 }];
      return [];
  }
}
