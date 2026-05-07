import type { ApiRequestMeta, ApiResult } from "../../../shared/types/api.types.js";
import type {
  MailListRequest,
  MailListResponse,
  MailReadRequest,
  MailReadResponse,
  MailClaimAttachmentRequest,
  MailClaimAttachmentResponse,
  MailClaimAllRequest,
  MailClaimAllResponse,
  MailDeleteRequest,
  MailDeleteResponse,
  MailItem,
} from "../../../shared/types/mail.types.js";

export interface MailAdapter {
  list(request: MailListRequest): ApiResult<MailListResponse>;
  read(request: MailReadRequest): ApiResult<MailReadResponse>;
  claimAttachment(request: MailClaimAttachmentRequest): ApiResult<MailClaimAttachmentResponse>;
  claimAll(request: MailClaimAllRequest): ApiResult<MailClaimAllResponse>;
  delete(request: MailDeleteRequest): ApiResult<MailDeleteResponse>;
}

export interface MailVmState {
  mails: MailItem[];
  unreadCount: number;
  errorCode?: string;
}

export class MailVm {
  private vmState: MailVmState = { mails: [], unreadCount: 0 };

  constructor(
    private readonly adapter: MailAdapter,
    private readonly metaFactory: () => ApiRequestMeta,
  ) {}

  snapshot(): MailVmState {
    return { ...this.vmState, mails: [...this.vmState.mails] };
  }

  load(): MailVmState {
    const result = this.adapter.list({ meta: this.metaFactory() });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.vmState = { mails: result.data.mails, unreadCount: result.data.unreadCount };
    return this.snapshot();
  }

  read(mailId: string): MailVmState {
    const result = this.adapter.read({ meta: this.metaFactory(), mailId });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    const idx = this.vmState.mails.findIndex((m) => m.mailId === mailId);
    if (idx !== -1) {
      const newMails = [...this.vmState.mails];
      newMails[idx] = result.data.mail;
      this.vmState = { ...this.vmState, mails: newMails };
    }
    return this.snapshot();
  }

  claimAttachment(mailId: string): MailVmState {
    const result = this.adapter.claimAttachment({ meta: this.metaFactory(), mailId });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    const idx = this.vmState.mails.findIndex((m) => m.mailId === mailId);
    if (idx !== -1) {
      const newMails = [...this.vmState.mails];
      newMails[idx] = result.data.mail;
      this.vmState = { ...this.vmState, mails: newMails };
    }
    return this.snapshot();
  }

  claimAll(): MailVmState {
    const result = this.adapter.claimAll({ meta: this.metaFactory() });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    return this.load();
  }

  delete(mailId: string): MailVmState {
    const result = this.adapter.delete({ meta: this.metaFactory(), mailId });
    if (!result.ok || !result.data) {
      this.vmState = { ...this.vmState, errorCode: result.errorCode };
      return this.snapshot();
    }
    this.vmState = {
      ...this.vmState,
      mails: this.vmState.mails.filter((m) => m.mailId !== mailId),
    };
    return this.snapshot();
  }
}
