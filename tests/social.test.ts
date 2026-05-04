import { describe, it, expect } from "vitest";
import {
  checkChatRateLimit,
  validateChatContent,
  filterSensitiveWords,
  getGuildPermissions,
  canPromoteTo,
  calculateGuildMaxMembers,
  calculateGuildLevelUpCost,
  createWarStateMachine,
  advanceWarPhase,
  canRegisterForWar
} from "../shared/domain/social.js";
import { FakeSocialCloudFunction } from "../server/cloudfunctions/social/index.js";
import type { ChatChannel, GuildRole, WarPhase } from "../shared/types/social.types.js";

describe("social domain", () => {
  describe("checkChatRateLimit", () => {
    const baseState = (channel: ChatChannel) => ({
      channel,
      lastMessageAt: 0,
      messageCount: 0,
      windowStartAt: 0
    });

    it("allows message when cooldown elapsed for world channel", () => {
      const result = checkChatRateLimit(baseState("world"), 25, false, 10000);
      expect(result.allowed).toBe(true);
    });

    it("blocks message when cooldown not elapsed for world channel", () => {
      const state = { ...baseState("world"), lastMessageAt: 9000 };
      const result = checkChatRateLimit(state, 25, false, 10000);
      expect(result.allowed).toBe(false);
      expect(result.reason).toBe("cooldown");
    });

    it("allows VIP with shorter cooldown", () => {
      const state = { ...baseState("world"), lastMessageAt: 8000 };
      const result = checkChatRateLimit(state, 25, true, 10000);
      expect(result.allowed).toBe(true);
    });

    it("blocks low level player from world channel", () => {
      const result = checkChatRateLimit(baseState("world"), 10, false, 10000);
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("level_required");
    });

    it("allows guild channel for any level", () => {
      const result = checkChatRateLimit(baseState("guild"), 1, false, 10000);
      expect(result.allowed).toBe(true);
    });

    it("trade channel has longer cooldown", () => {
      const state = { ...baseState("trade"), lastMessageAt: 15000 };
      const result = checkChatRateLimit(state, 25, false, 30000);
      expect(result.allowed).toBe(false);
    });
  });

  describe("validateChatContent", () => {
    it("validates normal content", () => {
      const result = validateChatContent("你好世界", "world");
      expect(result.valid).toBe(true);
      expect(result.sanitized).toBe("你好世界");
    });

    it("rejects empty content", () => {
      const result = validateChatContent("  ", "world");
      expect(result.valid).toBe(false);
      expect(result.reason).toBe("empty_content");
    });

    it("truncates long content", () => {
      const longContent = "a".repeat(100);
      const result = validateChatContent(longContent, "world");
      expect(result.valid).toBe(true);
      expect(result.sanitized.length).toBe(60);
      expect(result.reason).toBe("truncated");
    });
  });

  describe("filterSensitiveWords", () => {
    it("replaces sensitive words with asterisks", () => {
      const result = filterSensitiveWords("这是一个敏感词测试", ["敏感词"]);
      expect(result).toBe("这是一个***测试");
    });

    it("handles multiple sensitive words", () => {
      const result = filterSensitiveWords("包含词A和词B的内容", ["词A", "词B"]);
      expect(result).toBe("包含**和**的内容");
    });

    it("returns original when no sensitive words", () => {
      const result = filterSensitiveWords("正常内容", ["违禁"]);
      expect(result).toBe("正常内容");
    });
  });

  describe("getGuildPermissions", () => {
    it("leader has all permissions", () => {
      const perm = getGuildPermissions("leader");
      expect(perm.canInvite).toBe(true);
      expect(perm.canKick).toBe(true);
      expect(perm.canDisband).toBe(true);
      expect(perm.canTransferLeader).toBe(true);
    });

    it("member has no admin permissions", () => {
      const perm = getGuildPermissions("member");
      expect(perm.canInvite).toBe(false);
      expect(perm.canKick).toBe(false);
      expect(perm.canDisband).toBe(false);
    });

    it("vice_leader can invite and kick but not disband", () => {
      const perm = getGuildPermissions("vice_leader");
      expect(perm.canInvite).toBe(true);
      expect(perm.canKick).toBe(true);
      expect(perm.canDisband).toBe(false);
    });

    it("elder can invite but not kick", () => {
      const perm = getGuildPermissions("elder");
      expect(perm.canInvite).toBe(true);
      expect(perm.canKick).toBe(false);
    });

    it("recruit has no permissions", () => {
      const perm = getGuildPermissions("recruit");
      expect(perm.canInvite).toBe(false);
      expect(perm.canKick).toBe(false);
    });
  });

  describe("canPromoteTo", () => {
    it("leader can promote member to elder", () => {
      expect(canPromoteTo("leader", "member", "elder")).toBe(true);
    });

    it("vice_leader cannot promote to leader", () => {
      expect(canPromoteTo("vice_leader", "elder", "leader")).toBe(false);
    });

    it("member cannot promote anyone", () => {
      expect(canPromoteTo("member", "recruit", "member")).toBe(false);
    });

    it("cannot promote someone of equal or higher rank", () => {
      expect(canPromoteTo("leader", "leader", "vice_leader")).toBe(false);
    });
  });

  describe("calculateGuildMaxMembers", () => {
    it("returns 30 for level 1", () => {
      expect(calculateGuildMaxMembers(1)).toBe(30);
    });

    it("returns 80 for level 11+", () => {
      expect(calculateGuildMaxMembers(11)).toBe(80);
      expect(calculateGuildMaxMembers(20)).toBe(80);
    });

    it("increases by 5 per level", () => {
      expect(calculateGuildMaxMembers(2)).toBe(35);
      expect(calculateGuildMaxMembers(5)).toBe(50);
    });
  });

  describe("calculateGuildLevelUpCost", () => {
    it("increases exponentially", () => {
      const cost1 = calculateGuildLevelUpCost(1);
      const cost2 = calculateGuildLevelUpCost(2);
      expect(cost2).toBeGreaterThan(cost1);
    });
  });

  describe("war state machine", () => {
    it("starts in idle phase", () => {
      const machine = createWarStateMachine(0, 0);
      expect(machine.phase).toBe("idle");
    });

    it("starts registration when a valid window is provided", () => {
      const machine = createWarStateMachine(1000, 2 * 60 * 60 * 1000);

      expect(machine.phase).toBe("registration");
      expect(machine.phaseStartAt).toBe(1000);
      expect(machine.phaseEndAt).toBe(1000 + 30 * 60 * 1000);
    });

    it("advances from registration through battle and settlement", () => {
      const machine = createWarStateMachine(0, 2 * 60 * 60 * 1000);

      expect(advanceWarPhase(machine, 10 * 60 * 1000).phase).toBe("registration");
      expect(advanceWarPhase(machine, 31 * 60 * 1000).phase).toBe("preparation");
      expect(advanceWarPhase(machine, 36 * 60 * 1000).phase).toBe("battle");
      expect(advanceWarPhase(machine, 96 * 60 * 1000).phase).toBe("settlement");
      expect(advanceWarPhase(machine, 106 * 60 * 1000).phase).toBe("idle");
    });
  });

  describe("canRegisterForWar", () => {
    it("allows registration during registration phase", () => {
      const result = canRegisterForWar("registration", 2, "leader");
      expect(result.allowed).toBe(true);
    });

    it("blocks registration outside registration phase", () => {
      const result = canRegisterForWar("battle", 2, "leader");
      expect(result.allowed).toBe(false);
      expect(result.reason).toBe("registration_closed");
    });

    it("blocks players below rebirth 2", () => {
      const result = canRegisterForWar("registration", 1, "leader");
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("rebirth_required");
    });

    it("blocks non-leadership roles", () => {
      const result = canRegisterForWar("registration", 2, "member");
      expect(result.allowed).toBe(false);
      expect(result.reason).toBe("permission_denied");
    });
  });

  describe("FakeSocialCloudFunction", () => {
    const meta = {
      requestId: "chat-send-001",
      roleId: "role_chat_cloud_001",
      configVersion: "2026.05.03.001",
      timestamp: 1777800000000,
      nonce: "chat"
    };

    it("rejects client system chat messages", () => {
      const social = new FakeSocialCloudFunction();

      expect(social.sendChat({ meta, channel: "system", content: "notice" })).toMatchObject({
        ok: false,
        errorCode: "ERR_CHAT_SYSTEM_FORBIDDEN"
      });
    });

    it("keeps repeated chat send requests idempotent", () => {
      const social = new FakeSocialCloudFunction();
      social.setProfile(meta.roleId, { level: 30 });

      const request = { meta, channel: "world" as const, content: "hello" };
      const first = social.sendChat(request);
      const second = social.sendChat(request);
      const history = social.getHistory("world");

      expect(first).toEqual(second);
      expect(history.data?.messages).toHaveLength(1);
    });

    it("rejects conflicting chat idempotency keys", () => {
      const social = new FakeSocialCloudFunction();
      social.setProfile(meta.roleId, { level: 30 });
      expect(social.sendChat({ meta, channel: "world", content: "hello" }).ok).toBe(true);

      expect(social.sendChat({ meta, channel: "world", content: "changed" })).toMatchObject({
        ok: false,
        errorCode: "ERR_CHAT_IDEMPOTENCY_CONFLICT"
      });
    });
  });
});
