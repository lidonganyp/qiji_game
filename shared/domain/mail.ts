import type { MailAttachment, MailItem, MailState, MailType } from "../types/mail.types.js";
export type { MailAttachment, MailItem, MailState, MailType };

export function createMailState(): MailState {
  return { mails: [], nextMailId: 1 };
}

export function getMailExpiryMs(mailType: MailType): number {
  switch (mailType) {
    case "compensation":
      return 14 * 24 * 60 * 60 * 1000;
    case "payment":
      return 30 * 24 * 60 * 60 * 1000;
    default:
      return 7 * 24 * 60 * 60 * 1000;
  }
}

export function getMaxMailCapacity(vipLevel: number): number {
  return Math.min(200, 100 + vipLevel * 10);
}

export function getMaxAttachmentsPerMail(): number {
  return 8;
}

export function sendMail(
  state: MailState,
  mailType: MailType,
  senderName: string,
  subject: string,
  body: string,
  attachments: { itemId: string; amount: number }[],
  nowMs: number,
  customExpiryDays?: number,
): { state: MailState; mailId: string } {
  const mailId = `mail_${state.nextMailId}`;
  const expiryMs = customExpiryDays
    ? customExpiryDays * 24 * 60 * 60 * 1000
    : getMailExpiryMs(mailType);

  const mailAttachments: MailAttachment[] = attachments
    .slice(0, getMaxAttachmentsPerMail())
    .map((a) => ({
      itemId: a.itemId,
      amount: a.amount,
      claimed: false,
    }));

  const mail: MailItem = {
    mailId,
    mailType,
    senderName,
    subject,
    body,
    attachments: mailAttachments,
    isRead: false,
    createdAt: nowMs,
    expiresAt: nowMs + expiryMs,
  };

  return {
    state: {
      mails: [...state.mails, mail],
      nextMailId: state.nextMailId + 1,
    },
    mailId,
  };
}

export function readMail(state: MailState, mailId: string): MailItem | null {
  const mail = state.mails.find((m) => m.mailId === mailId);
  if (!mail) return null;
  return mail;
}

export function markAsRead(state: MailState, mailId: string): MailState {
  const idx = state.mails.findIndex((m) => m.mailId === mailId);
  if (idx === -1) return state;

  const newMails = [...state.mails];
  newMails[idx] = { ...newMails[idx], isRead: true };
  return { ...state, mails: newMails };
}

export function claimAttachment(
  state: MailState,
  mailId: string,
):
  | { ok: true; state: MailState; claimedItems: { itemId: string; amount: number }[] }
  | { ok: false; state: MailState; claimedItems: []; errorCode: string } {
  const idx = state.mails.findIndex((m) => m.mailId === mailId);
  if (idx === -1) return { ok: false, state, claimedItems: [], errorCode: "mail_not_found" };

  const mail = state.mails[idx];
  const claimedItems: { itemId: string; amount: number }[] = [];

  const newAttachments = mail.attachments.map((a) => {
    if (!a.claimed) {
      claimedItems.push({ itemId: a.itemId, amount: a.amount });
      return { ...a, claimed: true };
    }
    return a;
  });

  const newMails = [...state.mails];
  newMails[idx] = { ...mail, attachments: newAttachments };

  return { ok: true, state: { ...state, mails: newMails }, claimedItems };
}

export function claimAllAttachments(state: MailState): {
  state: MailState;
  claimedItems: { itemId: string; amount: number }[];
  unclaimedMails: number;
} {
  let allClaimed: { itemId: string; amount: number }[] = [];
  let unclaimedMails = 0;

  const newMails = state.mails.map((mail) => {
    const mailClaimed: { itemId: string; amount: number }[] = [];
    let hasUnclaimed = false;

    const newAttachments = mail.attachments.map((a) => {
      if (!a.claimed) {
        mailClaimed.push({ itemId: a.itemId, amount: a.amount });
        hasUnclaimed = true;
        return { ...a, claimed: true };
      }
      return a;
    });

    allClaimed = [...allClaimed, ...mailClaimed];
    if (hasUnclaimed) unclaimedMails++;

    return { ...mail, attachments: newAttachments };
  });

  return {
    state: { ...state, mails: newMails },
    claimedItems: allClaimed,
    unclaimedMails,
  };
}

export function deleteMail(state: MailState, mailId: string): MailState {
  const mail = state.mails.find((m) => m.mailId === mailId);
  if (!mail) return state;

  const hasUnclaimedAttachments = mail.attachments.some((a) => !a.claimed);
  if (hasUnclaimedAttachments) return state;

  return { ...state, mails: state.mails.filter((m) => m.mailId !== mailId) };
}

export function removeExpiredMails(state: MailState, nowMs: number): MailState {
  return {
    ...state,
    mails: state.mails.filter((m) => m.expiresAt > nowMs),
  };
}

export function getUnreadCount(state: MailState): number {
  return state.mails.filter((m) => !m.isRead).length;
}

export function getMailsWithUnclaimedAttachments(state: MailState): MailItem[] {
  return state.mails.filter((m) => m.attachments.some((a) => !a.claimed));
}
