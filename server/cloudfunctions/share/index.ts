import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  ConfigRecord,
  ShareTemplateConfig,
  TextConfig
} from "../../../shared/types/config.types.js";
import type {
  ShareGenerateRequest,
  ShareGenerateResponse
} from "../../../shared/types/share.types.js";

const BANNED_SHARE_TERMS = ["正版", "复刻", "MU"];
const SHARE_TTL_MS = 24 * 60 * 60 * 1000;

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakeShareCloudFunction([]) as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakeShareCloudFunction {
  constructor(private readonly records: ConfigRecord[]) {}

  generate(request: ShareGenerateRequest): ApiResult<ShareGenerateResponse> {
    const template = this.findOne<ShareTemplateConfig>(
      "share_template_config",
      "templateId",
      request.templateId
    );
    if (!template) {
      return error("ERR_CONFIG_MISSING", "error.config_missing");
    }

    const title = this.resolveText(template.titleKey, request.params);
    const body = this.resolveText(template.bodyTemplateKey, request.params);
    const maxLength = template.maxLength ?? 120;

    if (title.length + body.length > maxLength) {
      return error("ERR_SHARE_CONTENT_INVALID", "error.share_content_invalid");
    }

    if (template.sensitiveCheck !== false && hasBannedTerm(`${title}${body}`)) {
      return error("ERR_SHARE_CONTENT_INVALID", "error.share_content_invalid");
    }

    return {
      ok: true,
      data: {
        shareId: `${request.meta.roleId}:${template.templateId}:${request.meta.requestId}`,
        templateId: template.templateId,
        shareType: template.shareType,
        title,
        body,
        allowedChannels: template.allowedChannels,
        expiresAt: request.meta.timestamp + SHARE_TTL_MS
      }
    };
  }

  private resolveText(textKey: string, params: Record<string, string | number>): string {
    const text = this.findOne<TextConfig>("text_config", "textKey", textKey);
    const template = text?.value ?? textKey;

    return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, key: string) => {
      const value = params[key];
      return value === undefined ? "" : String(value);
    });
  }

  private findOne<T extends ConfigRecord>(
    table: string,
    key: string,
    value: string
  ): T | undefined {
    return this.records.find((record): record is T => record.table === table && record[key] === value);
  }
}

function hasBannedTerm(content: string): boolean {
  return BANNED_SHARE_TERMS.some((term) => content.includes(term));
}

function error<T>(errorCode: string, messageKey: string): ApiResult<T> {
  return {
    ok: false,
    errorCode,
    messageKey
  };
}
