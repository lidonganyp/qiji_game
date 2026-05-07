import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  ChatSendRequest,
  ChatSendResponse,
  ChatMessage,
  ChatChannel,
  FriendRequest,
  FriendInfo,
} from "../../../shared/types/social.types.js";

export interface SocialAdapter {
  sendChat(request: ChatSendRequest): ApiResult<ChatSendResponse>;
  getHistory(channel: ChatChannel, limit?: number): ApiResult<{ messages: ChatMessage[] }>;
  manageFriend(request: FriendRequest): ApiResult<{ success: boolean }>;
  getFriends(roleId: string): ApiResult<{ friends: FriendInfo[] }>;
}

export interface SocialVmState {
  messages: ChatMessage[];
  friends: FriendInfo[];
  lastSendResult: ChatSendResponse | null;
  errorCode?: string;
}

export class SocialVm {
  private state: SocialVmState = { messages: [], friends: [], lastSendResult: null };

  constructor(
    private readonly adapter: SocialAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): SocialVmState {
    return {
      ...this.state,
      messages: [...this.state.messages],
      friends: [...this.state.friends],
    };
  }

  sendChat(channel: ChatChannel, content: string, targetRoleId?: string): SocialVmState {
    const result = this.adapter.sendChat({
      meta: this.metaFactory(),
      channel,
      content,
      targetRoleId,
    });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = { ...this.state, lastSendResult: result.data };
    return this.snapshot();
  }

  loadHistory(channel: ChatChannel): SocialVmState {
    const result = this.adapter.getHistory(channel);
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = { ...this.state, messages: result.data.messages };
    return this.snapshot();
  }

  loadFriends(roleId: string): SocialVmState {
    const result = this.adapter.getFriends(roleId);
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.state = { ...this.state, friends: result.data.friends };
    return this.snapshot();
  }

  addFriend(targetRoleId: string): SocialVmState {
    const result = this.adapter.manageFriend({
      meta: this.metaFactory(),
      targetRoleId,
      action: "add",
    });
    if (!result.ok || !result.data) {
      this.state = { ...this.state, errorCode: result.errorCode };
      return this.snapshot();
    }
    return this.snapshot();
  }
}
