import type { ChatChannel, GuildRole, WarPhase } from "../types/social.types.js";

export interface ChatRateLimitState {
  channel: ChatChannel;
  lastMessageAt: number;
  messageCount: number;
  windowStartAt: number;
}

export interface ChatRateLimitResult {
  allowed: boolean;
  retryAfterSec: number;
  state: ChatRateLimitState;
  reason?: string;
}

export interface ChatRateLimitConfig {
  channel: ChatChannel;
  cooldownSec: number;
  vipCooldownSec: number;
  minLevel: number;
  maxLength: number;
}

const DEFAULT_CHAT_CONFIGS: Record<ChatChannel, ChatRateLimitConfig> = {
  world: { channel: "world", cooldownSec: 5, vipCooldownSec: 2, minLevel: 20, maxLength: 60 },
  guild: { channel: "guild", cooldownSec: 2, vipCooldownSec: 1, minLevel: 1, maxLength: 60 },
  private: { channel: "private", cooldownSec: 2, vipCooldownSec: 1, minLevel: 1, maxLength: 60 },
  war_alliance: { channel: "war_alliance", cooldownSec: 3, vipCooldownSec: 1, minLevel: 1, maxLength: 60 },
  system: { channel: "system", cooldownSec: 0, vipCooldownSec: 0, minLevel: 1, maxLength: 200 },
  trade: { channel: "trade", cooldownSec: 20, vipCooldownSec: 10, minLevel: 20, maxLength: 60 }
};

export function checkChatRateLimit(
  state: ChatRateLimitState,
  playerLevel: number,
  isVip: boolean,
  nowMs: number
): ChatRateLimitResult {
  const config = DEFAULT_CHAT_CONFIGS[state.channel];
  if (!config) {
    return { allowed: false, retryAfterSec: 999, state, reason: "unknown_channel" };
  }

  if (playerLevel < config.minLevel) {
    return {
      allowed: false,
      retryAfterSec: 999,
      state,
      reason: `level_required:${config.minLevel}`
    };
  }

  const cooldownMs = (isVip ? config.vipCooldownSec : config.cooldownSec) * 1000;
  const elapsed = nowMs - state.lastMessageAt;

  if (elapsed < cooldownMs) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil((cooldownMs - elapsed) / 1000),
      state,
      reason: "cooldown"
    };
  }

  const windowMs = 60 * 1000;
  const inCurrentWindow = nowMs - state.windowStartAt < windowMs;
  const nextState: ChatRateLimitState = {
    ...state,
    lastMessageAt: nowMs,
    windowStartAt: inCurrentWindow ? state.windowStartAt : nowMs,
    messageCount: inCurrentWindow ? state.messageCount + 1 : 1
  };

  return { allowed: true, retryAfterSec: 0, state: nextState };
}

export function validateChatContent(
  content: string,
  channel: ChatChannel
): { valid: boolean; sanitized: string; reason?: string } {
  const config = DEFAULT_CHAT_CONFIGS[channel];
  if (!config) {
    return { valid: false, sanitized: "", reason: "unknown_channel" };
  }

  const trimmed = content.trim();
  if (trimmed.length === 0) {
    return { valid: false, sanitized: "", reason: "empty_content" };
  }

  if (trimmed.length > config.maxLength) {
    return {
      valid: true,
      sanitized: trimmed.slice(0, config.maxLength),
      reason: "truncated"
    };
  }

  return { valid: true, sanitized: trimmed };
}

export function filterSensitiveWords(
  content: string,
  sensitiveWords: readonly string[]
): string {
  let result = content;
  for (const word of sensitiveWords) {
    const replacement = "*".repeat(word.length);
    result = result.split(word).join(replacement);
  }
  return result;
}

export interface GuildPermission {
  canInvite: boolean;
  canKick: boolean;
  canPromote: boolean;
  canDemote: boolean;
  canDisband: boolean;
  canTransferLeader: boolean;
  canEditSettings: boolean;
  canOpenAbyss: boolean;
  canSendMail: boolean;
  canManageFunds: boolean;
}

const GUILD_PERMISSIONS: Record<GuildRole, GuildPermission> = {
  leader: {
    canInvite: true,
    canKick: true,
    canPromote: true,
    canDemote: true,
    canDisband: true,
    canTransferLeader: true,
    canEditSettings: true,
    canOpenAbyss: true,
    canSendMail: true,
    canManageFunds: true
  },
  vice_leader: {
    canInvite: true,
    canKick: true,
    canPromote: true,
    canDemote: true,
    canDisband: false,
    canTransferLeader: false,
    canEditSettings: true,
    canOpenAbyss: true,
    canSendMail: true,
    canManageFunds: false
  },
  elder: {
    canInvite: true,
    canKick: false,
    canPromote: false,
    canDemote: false,
    canDisband: false,
    canTransferLeader: false,
    canEditSettings: false,
    canOpenAbyss: false,
    canSendMail: false,
    canManageFunds: false
  },
  member: {
    canInvite: false,
    canKick: false,
    canPromote: false,
    canDemote: false,
    canDisband: false,
    canTransferLeader: false,
    canEditSettings: false,
    canOpenAbyss: false,
    canSendMail: false,
    canManageFunds: false
  },
  recruit: {
    canInvite: false,
    canKick: false,
    canPromote: false,
    canDemote: false,
    canDisband: false,
    canTransferLeader: false,
    canEditSettings: false,
    canOpenAbyss: false,
    canSendMail: false,
    canManageFunds: false
  }
};

export function getGuildPermissions(role: GuildRole): GuildPermission {
  return { ...GUILD_PERMISSIONS[role] };
}

export function canPromoteTo(
  promoterRole: GuildRole,
  targetCurrentRole: GuildRole,
  targetNewRole: GuildRole
): boolean {
  const roleHierarchy: GuildRole[] = ["leader", "vice_leader", "elder", "member", "recruit"];
  const promoterIndex = roleHierarchy.indexOf(promoterRole);
  const targetIndex = roleHierarchy.indexOf(targetCurrentRole);
  const newIndex = roleHierarchy.indexOf(targetNewRole);

  if (promoterIndex >= targetIndex) return false;
  if (newIndex <= promoterIndex) return false;
  if (newIndex >= targetIndex) return false;

  return true;
}

export function calculateGuildMaxMembers(guildLevel: number): number {
  return Math.min(80, 30 + (guildLevel - 1) * 5);
}

export function calculateGuildLevelUpCost(currentLevel: number): number {
  return Math.floor(10000 * Math.pow(1.5, currentLevel - 1));
}

export interface WarStateMachine {
  phase: WarPhase;
  phaseStartAt: number;
  phaseEndAt: number;
}

export function createWarStateMachine(
  startAt: number,
  endAt: number
): WarStateMachine {
  if (endAt <= startAt) {
    return {
      phase: "idle",
      phaseStartAt: 0,
      phaseEndAt: 0
    };
  }

  return {
    phase: "registration",
    phaseStartAt: startAt,
    phaseEndAt: Math.min(endAt, startAt + 30 * 60 * 1000)
  };
}

export function advanceWarPhase(
  machine: WarStateMachine,
  nowMs: number
): WarStateMachine {
  const phases: { phase: WarPhase; durationMs: number }[] = [
    { phase: "registration", durationMs: 30 * 60 * 1000 },
    { phase: "preparation", durationMs: 5 * 60 * 1000 },
    { phase: "battle", durationMs: 60 * 60 * 1000 },
    { phase: "settlement", durationMs: 10 * 60 * 1000 }
  ];

  if (machine.phase === "idle" || nowMs < machine.phaseStartAt) {
    return { ...machine };
  }

  let currentTime = machine.phaseStartAt;
  let currentPhase: WarPhase = machine.phase;

  const startIndex = Math.max(0, phases.findIndex((p) => p.phase === currentPhase));
  for (let i = startIndex; i < phases.length; i += 1) {
    const p = phases[i];
    const phaseEnd = currentTime + p.durationMs;
    if (nowMs < phaseEnd) {
      currentPhase = p.phase;
      break;
    }

    currentTime = phaseEnd;
    const next = phases[i + 1];
    if (next) {
      currentPhase = next.phase;
    } else {
      currentPhase = "idle";
    }
  }

  return {
    phase: currentPhase,
    phaseStartAt: currentTime,
    phaseEndAt: currentTime + (phases.find(p => p.phase === currentPhase)?.durationMs ?? 0)
  };
}

export function canRegisterForWar(
  phase: WarPhase,
  playerRebirth: number,
  guildRole: GuildRole
): { allowed: boolean; reason?: string } {
  if (phase !== "registration") {
    return { allowed: false, reason: "registration_closed" };
  }

  if (playerRebirth < 2) {
    return { allowed: false, reason: "rebirth_required:2" };
  }

  const allowedRoles: GuildRole[] = ["leader", "vice_leader"];
  if (!allowedRoles.includes(guildRole)) {
    return { allowed: false, reason: "permission_denied" };
  }

  return { allowed: true };
}

export function validateTradePrice(
  price: number,
  referenceMin: number,
  referenceMax: number
): { valid: boolean; reason?: string } {
  if (price < referenceMin) {
    return { valid: false, reason: `price_too_low:min=${referenceMin}` };
  }

  if (price > referenceMax) {
    return { valid: false, reason: `price_too_high:max=${referenceMax}` };
  }

  return { valid: true };
}

export function calculateTradeTax(price: number): number {
  return Math.floor(price * 0.05);
}

export function calculateStallFee(hours: number): number {
  return hours * 100;
}

export function getDailyTradeLimit(
  baseLimit: number,
  vipLevel: number
): number {
  return baseLimit + vipLevel;
}

export function getDailyListLimit(
  baseLimit: number,
  vipLevel: number
): number {
  return baseLimit + vipLevel;
}
