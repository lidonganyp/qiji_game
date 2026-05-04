// server/runtime/cloudFunctionDispatch.ts
async function dispatchCloudFunction(service, event) {
  const action = event?.action;
  if (typeof action !== "string" || action.length === 0) {
    return {
      ok: false,
      errorCode: "ERR_UNKNOWN_ACTION",
      messageKey: "error.unknown_action"
    };
  }
  const handler = service[action];
  if (typeof handler !== "function") {
    return {
      ok: false,
      errorCode: "ERR_UNKNOWN_ACTION",
      messageKey: "error.unknown_action"
    };
  }
  return handler.call(service, event.data);
}

// server/cloudfunctions/share/index.ts
var BANNED_SHARE_TERMS = ["\u6B63\u7248", "\u590D\u523B", "MU"];
var SHARE_TTL_MS = 24 * 60 * 60 * 1e3;
var cloudFunction;
function getCloudFunction() {
  cloudFunction ??= new FakeShareCloudFunction([]);
  return cloudFunction;
}
async function main(event) {
  return dispatchCloudFunction(getCloudFunction(), event);
}
var FakeShareCloudFunction = class {
  constructor(records) {
    this.records = records;
  }
  records;
  generate(request) {
    const template = this.findOne(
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
  resolveText(textKey, params) {
    const text = this.findOne("text_config", "textKey", textKey);
    const template = text?.value ?? textKey;
    return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, key) => {
      const value = params[key];
      return value === void 0 ? "" : String(value);
    });
  }
  findOne(table, key, value) {
    return this.records.find((record) => record.table === table && record[key] === value);
  }
};
function hasBannedTerm(content) {
  return BANNED_SHARE_TERMS.some((term) => content.includes(term));
}
function error(errorCode, messageKey) {
  return {
    ok: false,
    errorCode,
    messageKey
  };
}
export {
  FakeShareCloudFunction,
  main
};
