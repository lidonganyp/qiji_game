import type { ApiRequestMeta } from "./api.types.js";

export type LeaderboardType = "power" | "level" | "wealth" | "guild";

export interface LeaderboardEntry {
  rank: number;
  roleId: string;
  roleName: string;
  value: number;
  guildName?: string;
}

export interface LeaderboardState {
  type: LeaderboardType;
  entries: LeaderboardEntry[];
  lastUpdatedAt: number;
}

export interface LeaderboardQueryRequest {
  meta: ApiRequestMeta;
  type: LeaderboardType;
  page?: number;
  pageSize?: number;
}

export interface LeaderboardQueryResponse {
  type: LeaderboardType;
  entries: LeaderboardEntry[];
  myRank: number;
  myValue: number;
  total: number;
  page: number;
}

export interface LeaderboardUpdateRequest {
  meta: ApiRequestMeta;
  type: LeaderboardType;
  roleId: string;
  roleName: string;
  value: number;
  guildName?: string;
}

export interface LeaderboardUpdateResponse {
  newRank: number;
}
