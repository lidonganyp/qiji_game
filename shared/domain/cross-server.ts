import type {
  CrossServerConfig,
  CrossServerPhase,
  CrossServerPlayerRef,
  CrossServerTradeOrder
} from "../types/cross-server.types.js";

export const CROSS_SERVER_CONFIG: CrossServerConfig = {
  phase: "single",
  clusterSize: 8,
  clusterMergeThreshold: 30,
  globalOpenDays: 90
};

export function getCrossServerScope(
  config: CrossServerConfig,
  daysSinceOpen: number
): CrossServerPhase {
  if (daysSinceOpen >= config.globalOpenDays) return "global";
  if (daysSinceOpen >= config.clusterMergeThreshold) return "cluster";
  return "single";
}

export function shouldEnableCrossServerFeature(
  feature: string,
  daysSinceOpen: number
): boolean {
  const scope = getCrossServerScope(CROSS_SERVER_CONFIG, daysSinceOpen);

  switch (feature) {
    case "cross_arena":
      return scope === "cluster" || scope === "global";
    case "cross_trade":
      return scope === "global";
    case "cross_boss":
      return scope === "cluster" || scope === "global";
    case "cross_chat":
      return scope === "cluster" || scope === "global";
    case "cross_ranking":
      return scope === "global";
    case "cross_guild_war":
      return scope === "global";
    default:
      return false;
  }
}

export function generateCrossServerPlayerRef(
  roleId: string,
  serverId: string,
  displayName: string,
  level: number,
  power: number,
  guildId: string | null,
  guildName: string | null
): CrossServerPlayerRef {
  return { roleId, serverId, displayName, level, power, guildId, guildName };
}

export function validateCrossServerTrade(
  order: CrossServerTradeOrder,
  buyerServerId: string,
  now: number
): { valid: boolean; reason?: string } {
  if (order.status !== "active") {
    return { valid: false, reason: "order_not_active" };
  }
  if (now > order.expiresAt) {
    return { valid: false, reason: "order_expired" };
  }
  if (order.seller.serverId === buyerServerId) {
    return { valid: false, reason: "same_server" };
  }
  return { valid: true };
}
