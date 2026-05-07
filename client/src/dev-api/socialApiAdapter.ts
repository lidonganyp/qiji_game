import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  ChatChannel,
  ChatMessage,
  ChatSendRequest,
  ChatSendResponse,
  FriendInfo,
  FriendRequest,
} from "../../../shared/types/social.types.js";
import { type FakeSocialCloudFunction } from "../../../server/cloudfunctions/social/index.js";

export class SocialApiAdapter {
  constructor(private readonly fn: FakeSocialCloudFunction) {}
  sendChat(req: ChatSendRequest): ApiResult<ChatSendResponse> {
    return this.fn.sendChat(req);
  }
  getHistory(channel: ChatChannel, limit?: number): ApiResult<{ messages: ChatMessage[] }> {
    return this.fn.getHistory(channel, limit);
  }
  manageFriend(req: FriendRequest): ApiResult<{ success: boolean }> {
    return this.fn.manageFriend(req);
  }
  getFriends(roleId: string): ApiResult<{ friends: FriendInfo[] }> {
    return this.fn.getFriends(roleId);
  }
}
