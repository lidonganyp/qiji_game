import type { ApiRequestMeta } from "./api.types.js";
import type { AssetLedgerEntry, PlayerAssetState } from "./asset.types.js";

export type MailType = "system" | "guild" | "trade" | "compensation" | "payment" | "season";

export interface MailAttachment {
  itemId: string;
  amount: number;
  claimed: boolean;
}

export interface MailItem {
  mailId: string;
  mailType: MailType;
  senderName: string;
  subject: string;
  body: string;
  attachments: MailAttachment[];
  isRead: boolean;
  createdAt: number;
  expiresAt: number;
}

export interface MailState {
  mails: MailItem[];
  nextMailId: number;
}

export interface MailListRequest {
  meta: ApiRequestMeta;
}

export interface MailListResponse {
  mails: MailItem[];
  unreadCount: number;
}

export interface MailReadRequest {
  meta: ApiRequestMeta;
  mailId: string;
}

export interface MailReadResponse {
  mail: MailItem;
}

export interface MailClaimAttachmentRequest {
  meta: ApiRequestMeta;
  mailId: string;
}

export interface MailClaimAttachmentResponse {
  claimedItems: { itemId: string; amount: number }[];
  mail: MailItem;
  assetApplied: boolean;
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
}

export interface MailClaimAllRequest {
  meta: ApiRequestMeta;
}

export interface MailClaimAllResponse {
  claimedItems: { itemId: string; amount: number }[];
  unclaimedMails: number;
  assetApplied: boolean;
  ledgerEntries: AssetLedgerEntry[];
  assetSnapshot: PlayerAssetState;
}

export interface MailDeleteRequest {
  meta: ApiRequestMeta;
  mailId: string;
}

export interface MailDeleteResponse {
  success: boolean;
}

export interface MailSendSystemRequest {
  meta: ApiRequestMeta;
  targetRoleId: string;
  subject: string;
  body: string;
  attachments: { itemId: string; amount: number }[];
  mailType: MailType;
  expiryDays: number;
}

export interface MailSendSystemResponse {
  mailId: string;
}
