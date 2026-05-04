import type { ApiRequestMeta } from "./api.types.js";
import type { TradeStatus } from "./trade.types.js";

export type ChatChannel = "world" | "guild" | "private" | "war_alliance" | "system" | "trade";

export type GuildRole = "leader" | "vice_leader" | "elder" | "member" | "recruit";

export type FriendStatus = "online" | "offline" | "busy";

export type WarPhase = "registration" | "preparation" | "battle" | "settlement" | "idle";

export interface ChatMessage {
  messageId: string;
  channel: ChatChannel;
  senderRoleId: string;
  senderName: string;
  content: string;
  serverTime: number;
  itemLink?: { itemId: string; quality: string };
}

export interface ChatSendRequest {
  meta: ApiRequestMeta;
  channel: ChatChannel;
  content: string;
  targetRoleId?: string;
  itemLink?: { itemId: string };
}

export interface ChatSendResponse {
  messageId: string;
  filteredContent: string;
  serverTime: number;
}

export interface ChatConfig {
  channel: ChatChannel;
  cooldownSec: number;
  vipCooldownSec?: number;
  minLevel?: number;
  maxLength: number;
  retentionHours: number;
}

export interface FriendInfo {
  roleId: string;
  name: string;
  level: number;
  rebirth: number;
  status: FriendStatus;
  lastOnlineAt: number;
}

export interface FriendRequest {
  meta: ApiRequestMeta;
  targetRoleId: string;
  action: "add" | "remove" | "block" | "unblock";
}

export interface FriendListResponse {
  friends: FriendInfo[];
  blacklist: string[];
  pendingRequests: { roleId: string; name: string }[];
}

export interface GuildInfo {
  guildId: string;
  name: string;
  level: number;
  memberCount: number;
  maxMembers: number;
  leaderRoleId: string;
  leaderName: string;
  contribution: number;
  funds: number;
  createdAt: number;
}

export interface GuildMember {
  roleId: string;
  name: string;
  level: number;
  rebirth: number;
  role: GuildRole;
  contribution: number;
  weeklyContribution: number;
  joinedAt: number;
  lastActiveAt: number;
}

export interface GuildCreateRequest {
  meta: ApiRequestMeta;
  name: string;
}

export interface GuildJoinRequest {
  meta: ApiRequestMeta;
  guildId: string;
}

export interface GuildManageRequest {
  meta: ApiRequestMeta;
  guildId: string;
  action: "promote" | "demote" | "kick" | "disband" | "transfer_leader";
  targetRoleId?: string;
  newRole?: GuildRole;
}

export interface GuildDonateRequest {
  meta: ApiRequestMeta;
  guildId: string;
  amount: number;
}

export interface GuildDetailResponse {
  guild: GuildInfo;
  members: GuildMember[];
  myRole: GuildRole;
  dailyRallyActive: boolean;
  abyssOpen: boolean;
}

export interface StallItem {
  stallId: string;
  sellerRoleId: string;
  sellerName: string;
  itemId: string;
  itemName: string;
  quality: string;
  level: number;
  price: number;
  currencyType: "lingshi" | "xianyu_unbound";
  listedAt: number;
  expiresAt: number;
}

export interface StallListRequest {
  meta: ApiRequestMeta;
  filters?: {
    quality?: string;
    slot?: string;
    minLevel?: number;
    maxLevel?: number;
    minPrice?: number;
    maxPrice?: number;
    currencyType?: string;
  };
  sortBy?: "price_asc" | "price_desc" | "level_desc" | "time_desc";
  page?: number;
}

export interface StallListResponse {
  items: StallItem[];
  total: number;
  myDailyListed: number;
  maxDailyListed: number;
}

export interface StallSellRequest {
  meta: ApiRequestMeta;
  itemId: string;
  price: number;
  currencyType: "lingshi" | "xianyu_unbound";
}

export interface StallBuyRequest {
  meta: ApiRequestMeta;
  stallId: string;
}

export interface StallBuyResponse {
  stallId: string;
  itemId: string;
  price: number;
  tradeLockUntil: number;
}

export interface TradePostItem {
  tradeId: string;
  sellerRoleId: string;
  sellerName: string;
  itemId: string;
  itemName: string;
  quality: string;
  level: number;
  price: number;
  listedAt: number;
  expiresAt: number;
}

export interface TradePostListRequest {
  meta: ApiRequestMeta;
  filters?: {
    quality?: string;
    slot?: string;
    minLevel?: number;
    maxLevel?: number;
    minPrice?: number;
    maxPrice?: number;
  };
  sortBy?: string;
  page?: number;
}

export interface TradePostListResponse {
  items: TradePostItem[];
  total: number;
  myDailyListed: number;
  maxDailyListed: number;
  myDailyBought: number;
  maxDailyBought: number;
}

export interface TradePostSellRequest {
  meta: ApiRequestMeta;
  itemId: string;
  price: number;
}

export interface TradePostBuyRequest {
  meta: ApiRequestMeta;
  tradeId: string;
}

export interface TradePostBuyResponse {
  tradeId: string;
  itemId: string;
  price: number;
  taxAmount: number;
  tradeLockUntil: number;
}

export interface WarAllianceInfo {
  matchId: string;
  phase: WarPhase;
  startAt: number;
  endAt: number;
  registeredGuilds: { guildId: string; name: string; memberCount: number }[];
  myGuildRegistered: boolean;
  myGuildRank?: number;
}

export interface WarAllianceRegisterRequest {
  meta: ApiRequestMeta;
  guildId: string;
}

export interface WarAllianceEvent {
  seq: number;
  serverId: string;
  roleId: string;
  eventType: string;
  payload: Record<string, unknown>;
  requestId: string;
}

export interface WarAllianceScoreSnapshot {
  matchId: string;
  guildId: string;
  serverId: string;
  score: number;
  rank: number;
  updatedAt: number;
}

export interface WarAllianceRewardOrder {
  matchId: string;
  roleId: string;
  rewardGroupId: string;
  status: "pending" | "delivered" | "failed";
  requestId: string;
}

export interface CrossServerGroup {
  groupId: string;
  serverIds: string[];
  seasonId: string;
  status: "active" | "closed";
}

export interface CrossServerMatch {
  matchId: string;
  groupId: string;
  startAt: number;
  endAt: number;
  phase: WarPhase;
  ruleVersion: string;
}

export interface CrossServerParticipant {
  matchId: string;
  serverId: string;
  guildId: string;
  roleId: string;
  powerSnapshot: number;
  joinAt: number;
}
