export type CrossServerPhase = "single" | "cluster" | "global";

export interface CrossServerConfig {
  phase: CrossServerPhase;
  clusterSize: number;
  clusterMergeThreshold: number;
  globalOpenDays: number;
}

export interface ServerNode {
  serverId: string;
  serverName: string;
  openTime: number;
  status: "hot" | "normal" | "recommend" | "full" | "maintenance";
  playerCount: number;
  maxPlayers: number;
  clusterId: string | null;
}

export interface CrossServerPlayerRef {
  roleId: string;
  serverId: string;
  displayName: string;
  level: number;
  power: number;
  guildId: string | null;
  guildName: string | null;
}

export interface CrossServerGuildRef {
  guildId: string;
  serverId: string;
  guildName: string;
  level: number;
  memberCount: number;
  power: number;
}

export interface CrossServerBossState {
  bossId: string;
  serverId: string;
  hp: number;
  maxHp: number;
  phase: number;
  participants: number;
  startedAt: number;
}

export interface CrossServerArenaMatch {
  matchId: string;
  playerA: CrossServerPlayerRef;
  playerB: CrossServerPlayerRef;
  status: "pending" | "in_progress" | "finished";
  result: "a_win" | "b_win" | "draw" | null;
  startedAt: number;
}

export interface CrossServerTradeOrder {
  orderId: string;
  seller: CrossServerPlayerRef;
  itemId: string;
  itemName: string;
  price: number;
  currency: "lingshi" | "xianyu" | "xianyu_bound";
  listedAt: number;
  expiresAt: number;
  status: "active" | "sold" | "expired" | "cancelled";
}

export interface CrossServerChatMessage {
  messageId: string;
  channel: "cross_server" | "cross_guild";
  sender: CrossServerPlayerRef;
  content: string;
  serverTime: number;
}

export interface CrossServerRankingEntry {
  rank: number;
  player: CrossServerPlayerRef;
  score: number;
  updatedAt: number;
}

export interface CrossServerEventConfig {
  eventId: string;
  eventName: string;
  scope: "cluster" | "global";
  startTime: number;
  endTime: number;
  minLevel: number;
  maxParticipants: number;
  rewards: CrossServerEventReward[];
}

export interface CrossServerEventReward {
  rankRange: [number, number];
  items: { itemId: string; amount: number }[];
}
