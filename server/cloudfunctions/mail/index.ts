import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  MailListRequest, MailListResponse,
  MailReadRequest, MailReadResponse,
  MailClaimAttachmentRequest, MailClaimAttachmentResponse,
  MailClaimAllRequest, MailClaimAllResponse,
  MailDeleteRequest, MailDeleteResponse,
  MailSendSystemRequest, MailSendSystemResponse
} from "../../../shared/types/mail.types.js";
import {
  createMailState,
  sendMail,
  markAsRead,
  claimAttachment,
  claimAllAttachments,
  deleteMail,
  removeExpiredMails,
  getUnreadCount,
  type MailState
} from "../../../shared/domain/mail.js";

export class FakeMailCloudFunction {
  private mailStates = new Map<string, MailState>();

  private getState(roleId: string): MailState {
    let state = this.mailStates.get(roleId);
    if (!state) {
      state = createMailState();
      this.mailStates.set(roleId, state);
    }
    return state;
  }

  sendSystemMail(request: MailSendSystemRequest): ApiResult<MailSendSystemResponse> {
    const state = this.getState(request.targetRoleId);
    const result = sendMail(
      state,
      request.mailType,
      "系统",
      request.subject,
      request.body,
      request.attachments,
      Date.now(),
      request.expiryDays
    );
    this.mailStates.set(request.targetRoleId, result.state);
    return { ok: true, data: { mailId: result.mailId } };
  }

  list(request: MailListRequest): ApiResult<MailListResponse> {
    let state = this.getState(request.meta.roleId);
    state = removeExpiredMails(state, Date.now());
    this.mailStates.set(request.meta.roleId, state);
    return { ok: true, data: { mails: state.mails, unreadCount: getUnreadCount(state) } };
  }

  read(request: MailReadRequest): ApiResult<MailReadResponse> {
    const state = this.getState(request.meta.roleId);
    const mail = state.mails.find((m) => m.mailId === request.mailId);
    if (!mail) return { ok: false, errorCode: "mail_not_found" };

    const newState = markAsRead(state, request.mailId);
    this.mailStates.set(request.meta.roleId, newState);
    const updatedMail = newState.mails.find((m) => m.mailId === request.mailId)!;
    return { ok: true, data: { mail: updatedMail } };
  }

  claimAttachment(request: MailClaimAttachmentRequest): ApiResult<MailClaimAttachmentResponse> {
    const state = this.getState(request.meta.roleId);
    const result = claimAttachment(state, request.mailId);
    if (!result.ok) return { ok: false, errorCode: result.errorCode };
    this.mailStates.set(request.meta.roleId, result.state);
    const mail = result.state.mails.find((m) => m.mailId === request.mailId)!;
    return { ok: true, data: { claimedItems: result.claimedItems, mail } };
  }

  claimAll(request: MailClaimAllRequest): ApiResult<MailClaimAllResponse> {
    const state = this.getState(request.meta.roleId);
    const result = claimAllAttachments(state);
    this.mailStates.set(request.meta.roleId, result.state);
    return { ok: true, data: { claimedItems: result.claimedItems, unclaimedMails: result.unclaimedMails } };
  }

  delete(request: MailDeleteRequest): ApiResult<MailDeleteResponse> {
    const state = this.getState(request.meta.roleId);
    const newState = deleteMail(state, request.mailId);
    if (newState === state) {
      return { ok: false, errorCode: "cannot_delete_mail" };
    }
    this.mailStates.set(request.meta.roleId, newState);
    return { ok: true, data: { success: true } };
  }
}
