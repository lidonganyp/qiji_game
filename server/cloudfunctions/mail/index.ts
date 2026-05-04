import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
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
import { InMemoryAssetStore } from "../../runtime/inMemoryAssetStore.js";
import { applyRewardAssets, emptyRewardAssets, toBoundRewards } from "../../runtime/rewardAssets.js";

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakeMailCloudFunction() as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakeMailCloudFunction {
  private mailStates = new Map<string, MailState>();
  private claimAttachmentRequests = new Map<string, { mailId: string; response: MailClaimAttachmentResponse }>();
  private claimAllRequests = new Map<string, MailClaimAllResponse>();

  constructor(private readonly assetStore = new InMemoryAssetStore()) {}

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
    const requestKey = `${request.meta.roleId}:${request.meta.requestId}:mail-claim`;
    const existing = this.claimAttachmentRequests.get(requestKey);
    if (existing) {
      if (existing.mailId !== request.mailId) {
        return { ok: false, errorCode: "ERR_MAIL_IDEMPOTENCY_CONFLICT", messageKey: "error.mail_idempotency_conflict" };
      }
      return { ok: true, data: cloneMailClaimAttachmentResponse(existing.response) };
    }

    const state = this.getState(request.meta.roleId);
    const result = claimAttachment(state, request.mailId);
    if (!result.ok) return { ok: false, errorCode: result.errorCode };
    const assets = applyRewardAssets({
      assetStore: this.assetStore,
      roleId: request.meta.roleId,
      rewards: toBoundRewards(result.claimedItems),
      source: "mail",
      operationId: `mail:${request.mailId}:claim`,
      createdAt: request.meta.timestamp
    });
    if (!assets.ok || !assets.data) {
      return { ok: false, errorCode: assets.errorCode, messageKey: assets.messageKey };
    }

    this.mailStates.set(request.meta.roleId, result.state);
    const mail = result.state.mails.find((m) => m.mailId === request.mailId)!;
    const response = { claimedItems: result.claimedItems, mail, ...assets.data };
    this.claimAttachmentRequests.set(requestKey, { mailId: request.mailId, response });
    return { ok: true, data: cloneMailClaimAttachmentResponse(response) };
  }

  claimAll(request: MailClaimAllRequest): ApiResult<MailClaimAllResponse> {
    const requestKey = `${request.meta.roleId}:${request.meta.requestId}:mail-claim-all`;
    const existing = this.claimAllRequests.get(requestKey);
    if (existing) {
      return { ok: true, data: cloneMailClaimAllResponse(existing) };
    }

    const state = this.getState(request.meta.roleId);
    const result = claimAllAttachments(state);
    const assets = applyRewardAssets({
      assetStore: this.assetStore,
      roleId: request.meta.roleId,
      rewards: toBoundRewards(result.claimedItems),
      source: "mail",
      operationId: `mail:${request.meta.requestId}:claim-all`,
      createdAt: request.meta.timestamp
    });
    if (!assets.ok || !assets.data) {
      return { ok: false, errorCode: assets.errorCode, messageKey: assets.messageKey };
    }

    this.mailStates.set(request.meta.roleId, result.state);
    const response = { claimedItems: result.claimedItems, unclaimedMails: result.unclaimedMails, ...assets.data };
    this.claimAllRequests.set(requestKey, response);
    return { ok: true, data: cloneMailClaimAllResponse(response) };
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

function cloneMailClaimAttachmentResponse(response: MailClaimAttachmentResponse): MailClaimAttachmentResponse {
  return {
    claimedItems: response.claimedItems.map((item) => ({ ...item })),
    mail: {
      ...response.mail,
      attachments: response.mail.attachments.map((attachment) => ({ ...attachment }))
    },
    assetApplied: response.assetApplied,
    ledgerEntries: response.ledgerEntries.map((entry) => ({ ...entry })),
    assetSnapshot: cloneAssetSnapshot(response.assetSnapshot)
  };
}

function cloneMailClaimAllResponse(response: MailClaimAllResponse): MailClaimAllResponse {
  return {
    claimedItems: response.claimedItems.map((item) => ({ ...item })),
    unclaimedMails: response.unclaimedMails,
    assetApplied: response.assetApplied,
    ledgerEntries: response.ledgerEntries.map((entry) => ({ ...entry })),
    assetSnapshot: cloneAssetSnapshot(response.assetSnapshot)
  };
}

function cloneAssetSnapshot(snapshot: ReturnType<typeof emptyRewardAssets>["assetSnapshot"]): ReturnType<typeof emptyRewardAssets>["assetSnapshot"] {
  return {
    roleId: snapshot.roleId,
    balances: { ...snapshot.balances },
    inventory: snapshot.inventory.map((stack) => ({ ...stack })),
    equipment: snapshot.equipment.map((equipment) => ({
      ...equipment,
      affixes: equipment.affixes.map((affix) => ({ ...affix })),
      buildTags: [...equipment.buildTags]
    })),
    ledger: snapshot.ledger.map((entry) => ({ ...entry })),
    appliedOperations: [...snapshot.appliedOperations]
  };
}
