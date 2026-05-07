import { describe, it, expect } from "vitest";
import {
  createMailState,
  sendMail,
  markAsRead,
  claimAttachment,
  claimAllAttachments,
  deleteMail,
  removeExpiredMails,
  getUnreadCount,
} from "../shared/domain/mail.js";
import { FakeMailCloudFunction } from "../server/cloudfunctions/mail/index.js";
import { InMemoryAssetStore } from "../server/runtime/inMemoryAssetStore.js";

describe("Mail Domain", () => {
  describe("createMailState", () => {
    it("should create empty mail state", () => {
      const state = createMailState();
      expect(state.mails).toEqual([]);
      expect(state.nextMailId).toBe(1);
    });
  });

  describe("sendMail", () => {
    it("should send a mail", () => {
      const state = createMailState();
      const now = Date.now();
      const result = sendMail(
        state,
        "system",
        "系统",
        "标题",
        "内容",
        [{ itemId: "gold", amount: 100 }],
        now,
      );
      expect(result.state.mails.length).toBe(1);
      expect(result.state.mails[0].subject).toBe("标题");
      expect(result.state.mails[0].isRead).toBe(false);
      expect(result.mailId).toBe("mail_1");
    });

    it("should increment mail id", () => {
      const state = createMailState();
      const now = Date.now();
      let result = sendMail(state, "system", "系统", "标题1", "内容", [], now);
      result = sendMail(result.state, "system", "系统", "标题2", "内容", [], now);
      expect(result.mailId).toBe("mail_2");
    });

    it("should cap attachments at max", () => {
      const state = createMailState();
      const now = Date.now();
      const attachments = Array.from({ length: 10 }, (_, i) => ({
        itemId: `item_${i}`,
        amount: 1,
      }));
      const result = sendMail(state, "system", "系统", "标题", "内容", attachments, now);
      expect(result.state.mails[0].attachments.length).toBe(8);
    });
  });

  describe("markAsRead", () => {
    it("should mark mail as read", () => {
      let state = createMailState();
      const now = Date.now();
      const result = sendMail(state, "system", "系统", "标题", "内容", [], now);
      state = markAsRead(result.state, result.mailId);
      expect(state.mails[0].isRead).toBe(true);
    });
  });

  describe("claimAttachment", () => {
    it("should claim attachment from mail", () => {
      const state = createMailState();
      const now = Date.now();
      const result = sendMail(
        state,
        "system",
        "系统",
        "标题",
        "内容",
        [{ itemId: "gold", amount: 100 }],
        now,
      );
      const claimResult = claimAttachment(result.state, result.mailId);
      expect(claimResult.ok).toBe(true);
      expect(claimResult.claimedItems.length).toBe(1);
      expect(claimResult.claimedItems[0].itemId).toBe("gold");
      expect(claimResult.state.mails[0].attachments[0].claimed).toBe(true);
    });

    it("should not claim already claimed attachments", () => {
      const state = createMailState();
      const now = Date.now();
      const result = sendMail(
        state,
        "system",
        "系统",
        "标题",
        "内容",
        [{ itemId: "gold", amount: 100 }],
        now,
      );
      let claimResult = claimAttachment(result.state, result.mailId);
      expect(claimResult.ok).toBe(true);
      claimResult = claimAttachment(claimResult.state, result.mailId);
      expect(claimResult.ok).toBe(true);
      expect(claimResult.claimedItems.length).toBe(0);
    });

    it("returns an explicit error for missing mail", () => {
      const result = claimAttachment(createMailState(), "missing_mail");
      expect(result).toMatchObject({ ok: false, errorCode: "mail_not_found" });
    });
  });

  describe("claimAllAttachments", () => {
    it("should claim all attachments from all mails", () => {
      const state = createMailState();
      const now = Date.now();
      let result = sendMail(
        state,
        "system",
        "系统",
        "标题1",
        "内容",
        [{ itemId: "gold", amount: 100 }],
        now,
      );
      result = sendMail(
        result.state,
        "system",
        "系统",
        "标题2",
        "内容",
        [{ itemId: "silver", amount: 200 }],
        now,
      );
      const claimResult = claimAllAttachments(result.state);
      expect(claimResult.claimedItems.length).toBe(2);
      expect(claimResult.unclaimedMails).toBe(2);
    });
  });

  describe("deleteMail", () => {
    it("should delete mail with all attachments claimed", () => {
      let state = createMailState();
      const now = Date.now();
      const result = sendMail(
        state,
        "system",
        "系统",
        "标题",
        "内容",
        [{ itemId: "gold", amount: 100 }],
        now,
      );
      const claimResult = claimAttachment(result.state, result.mailId);
      expect(claimResult.ok).toBe(true);
      state = deleteMail(claimResult.state, result.mailId);
      expect(state.mails.length).toBe(0);
    });

    it("should not delete mail with unclaimed attachments", () => {
      let state = createMailState();
      const now = Date.now();
      const result = sendMail(
        state,
        "system",
        "系统",
        "标题",
        "内容",
        [{ itemId: "gold", amount: 100 }],
        now,
      );
      state = deleteMail(result.state, result.mailId);
      expect(state.mails.length).toBe(1);
    });
  });

  describe("removeExpiredMails", () => {
    it("should remove expired mails", () => {
      let state = createMailState();
      const pastTime = Date.now() - 8 * 24 * 60 * 60 * 1000;
      const result = sendMail(state, "system", "系统", "标题", "内容", [], pastTime);
      state = removeExpiredMails(result.state, Date.now());
      expect(state.mails.length).toBe(0);
    });
  });

  describe("getUnreadCount", () => {
    it("should count unread mails", () => {
      const state = createMailState();
      const now = Date.now();
      const result = sendMail(state, "system", "系统", "标题", "内容", [], now);
      expect(getUnreadCount(result.state)).toBe(1);
    });
  });
});

describe("FakeMailCloudFunction", () => {
  const meta = {
    requestId: "mail-cloud-001",
    roleId: "role_mail_cloud_001",
    configVersion: "2026.05.03.001",
    timestamp: 1777800000000,
    nonce: "mail",
  };

  it("applies claimed attachments to the asset ledger idempotently", () => {
    const assetStore = new InMemoryAssetStore();
    const mail = new FakeMailCloudFunction(assetStore);
    const sent = mail.sendSystemMail({
      meta,
      targetRoleId: meta.roleId,
      subject: "reward",
      body: "reward",
      attachments: [{ itemId: "item_refine_stone", amount: 2 }],
      mailType: "system",
      expiryDays: 7,
    });
    expect(sent.ok).toBe(true);

    const claimMeta = { ...meta, requestId: "mail-claim-asset" };
    const first = mail.claimAttachment({ meta: claimMeta, mailId: sent.data!.mailId });
    const second = mail.claimAttachment({ meta: claimMeta, mailId: sent.data!.mailId });

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(first.data?.assetApplied).toBe(true);
    expect(second.data?.assetSnapshot.ledger).toHaveLength(1);
    expect(assetStore.getSnapshot(meta.roleId).inventory).toEqual([
      { itemId: "item_refine_stone", amount: 2, bindRule: "bound" },
    ]);
  });
});
