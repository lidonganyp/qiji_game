import type { ApiResult } from "../../../shared/types/api.types.js";
import { type FakeMailCloudFunction } from "../../../server/cloudfunctions/mail/index.js";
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
} from "../../../shared/types/mail.types.js";

export class MailApiAdapter {
  constructor(private readonly fn: FakeMailCloudFunction) {}

  list(request: MailListRequest): ApiResult<MailListResponse> {
    return this.fn.list(request);
  }

  read(request: MailReadRequest): ApiResult<MailReadResponse> {
    return this.fn.read(request);
  }

  claimAttachment(request: MailClaimAttachmentRequest): ApiResult<MailClaimAttachmentResponse> {
    return this.fn.claimAttachment(request);
  }

  claimAll(request: MailClaimAllRequest): ApiResult<MailClaimAllResponse> {
    return this.fn.claimAll(request);
  }

  delete(request: MailDeleteRequest): ApiResult<MailDeleteResponse> {
    return this.fn.delete(request);
  }
}
