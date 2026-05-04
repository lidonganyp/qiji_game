import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  ChatChannel,
  ChatMessage,
  ChatSendRequest,
  ChatSendResponse,
  FriendRequest,
  FriendInfo,
  GuildRole
} from "../../../shared/types/social.types.js";
import {
  checkChatRateLimit,
  validateChatContent,
  type ChatRateLimitState
} from "../../../shared/domain/social.js";

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakeSocialCloudFunction() as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakeSocialCloudFunction {
  private messages: ChatMessage[] = [];
  private messageIdCounter = 0;
  private chatRequests = new Map<string, { channel: ChatChannel; content: string; response: ChatSendResponse }>();
  private rateLimits: Map<string, ChatRateLimitState> = new Map();
  private friends: Map<string, FriendInfo[]> = new Map();
  private profiles: Map<string, { level: number; isVip: boolean }> = new Map();

  setProfile(roleId: string, profile: { level: number; isVip?: boolean }): void {
    this.profiles.set(roleId, { level: profile.level, isVip: profile.isVip ?? false });
  }

  sendChat(request: ChatSendRequest): ApiResult<ChatSendResponse> {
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
    const message: ChatMessage = {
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

  getHistory(channel: ChatChannel, limit: number = 50): ApiResult<{ messages: ChatMessage[] }> {
    const resolvedLimit = Number.isInteger(limit) && limit > 0 ? Math.min(limit, 100) : 50;
    const filtered = this.messages
      .filter((m) => m.channel === channel)
      .slice(-resolvedLimit);

    return { ok: true, data: { messages: filtered } };
  }

  manageFriend(request: FriendRequest): ApiResult<{ success: boolean }> {
    return { ok: true, data: { success: true } };
  }

  getFriends(roleId: string): ApiResult<{ friends: FriendInfo[] }> {
    return { ok: true, data: { friends: this.friends.get(roleId) ?? [] } };
  }
}
