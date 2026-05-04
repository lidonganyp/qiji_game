// server/runtime/cloudFunctionDispatch.ts
async function dispatchCloudFunction(service, event) {
  const action = event?.action;
  if (typeof action !== "string" || action.length === 0) {
    return {
      ok: false,
      errorCode: "ERR_UNKNOWN_ACTION",
      messageKey: "error.unknown_action"
    };
  }
  const handler = service[action];
  if (typeof handler !== "function") {
    return {
      ok: false,
      errorCode: "ERR_UNKNOWN_ACTION",
      messageKey: "error.unknown_action"
    };
  }
  return handler.call(service, event.data);
}

// shared/domain/social.ts
var DEFAULT_CHAT_CONFIGS = {
  world: { channel: "world", cooldownSec: 5, vipCooldownSec: 2, minLevel: 20, maxLength: 60 },
  guild: { channel: "guild", cooldownSec: 2, vipCooldownSec: 1, minLevel: 1, maxLength: 60 },
  private: { channel: "private", cooldownSec: 2, vipCooldownSec: 1, minLevel: 1, maxLength: 60 },
  war_alliance: { channel: "war_alliance", cooldownSec: 3, vipCooldownSec: 1, minLevel: 1, maxLength: 60 },
  system: { channel: "system", cooldownSec: 0, vipCooldownSec: 0, minLevel: 1, maxLength: 200 },
  trade: { channel: "trade", cooldownSec: 20, vipCooldownSec: 10, minLevel: 20, maxLength: 60 }
};
function checkChatRateLimit(state, playerLevel, isVip, nowMs) {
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
  const cooldownMs = (isVip ? config.vipCooldownSec : config.cooldownSec) * 1e3;
  const elapsed = nowMs - state.lastMessageAt;
  if (elapsed < cooldownMs) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil((cooldownMs - elapsed) / 1e3),
      state,
      reason: "cooldown"
    };
  }
  const windowMs = 60 * 1e3;
  const inCurrentWindow = nowMs - state.windowStartAt < windowMs;
  const nextState = {
    ...state,
    lastMessageAt: nowMs,
    windowStartAt: inCurrentWindow ? state.windowStartAt : nowMs,
    messageCount: inCurrentWindow ? state.messageCount + 1 : 1
  };
  return { allowed: true, retryAfterSec: 0, state: nextState };
}
function validateChatContent(content, channel) {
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

// server/cloudfunctions/social/index.ts
var cloudFunction;
function getCloudFunction() {
  cloudFunction ??= new FakeSocialCloudFunction();
  return cloudFunction;
}
async function main(event) {
  return dispatchCloudFunction(getCloudFunction(), event);
}
var FakeSocialCloudFunction = class {
  messages = [];
  messageIdCounter = 0;
  chatRequests = /* @__PURE__ */ new Map();
  rateLimits = /* @__PURE__ */ new Map();
  friends = /* @__PURE__ */ new Map();
  profiles = /* @__PURE__ */ new Map();
  setProfile(roleId, profile) {
    this.profiles.set(roleId, { level: profile.level, isVip: profile.isVip ?? false });
  }
  sendChat(request) {
    const roleId = request.meta.roleId;
    const requestKey = `${roleId}:${request.meta.requestId}:chat-send`;
    const existing = this.chatRequests.get(requestKey);
    if (existing) {
      if (existing.channel !== request.channel || existing.content !== request.content) {
        return { ok: false, errorCode: "ERR_CHAT_IDEMPOTENCY_CONFLICT", messageKey: "chat.idempotency_conflict" };
      }
      return { ok: true, data: { ...existing.response } };
    }
    if (request.channel === "system") {
      return { ok: false, errorCode: "ERR_CHAT_SYSTEM_FORBIDDEN", messageKey: "chat.system_forbidden" };
    }
    const profile = this.profiles.get(roleId) ?? { level: 1, isVip: false };
    const rateLimitKey = `${roleId}:${request.channel}`;
    const rateLimit = this.rateLimits.get(rateLimitKey) ?? {
      channel: request.channel,
      lastMessageAt: 0,
      messageCount: 0,
      windowStartAt: 0
    };
    const check = checkChatRateLimit(rateLimit, profile.level, profile.isVip, request.meta.timestamp);
    if (!check.allowed) {
      return { ok: false, errorCode: check.reason ?? "rate_limited", messageKey: "chat.rate_limited" };
    }
    const validation = validateChatContent(request.content, request.channel);
    if (!validation.valid) {
      return { ok: false, errorCode: "invalid_content", messageKey: validation.reason };
    }
    this.rateLimits.set(rateLimitKey, check.state);
    const messageId = `msg_${++this.messageIdCounter}`;
    const message = {
      messageId,
      channel: request.channel,
      senderRoleId: roleId,
      senderName: "player",
      content: validation.sanitized,
      serverTime: request.meta.timestamp
    };
    this.messages.push(message);
    const response = {
      messageId,
      filteredContent: message.content,
      serverTime: message.serverTime
    };
    this.chatRequests.set(requestKey, { channel: request.channel, content: request.content, response });
    return {
      ok: true,
      data: { ...response }
    };
  }
  getHistory(channel, limit = 50) {
    const resolvedLimit = Number.isInteger(limit) && limit > 0 ? Math.min(limit, 100) : 50;
    const filtered = this.messages.filter((m) => m.channel === channel).slice(-resolvedLimit);
    return { ok: true, data: { messages: filtered } };
  }
  manageFriend(request) {
    return { ok: true, data: { success: true } };
  }
  getFriends(roleId) {
    return { ok: true, data: { friends: this.friends.get(roleId) ?? [] } };
  }
};
export {
  FakeSocialCloudFunction,
  main
};
