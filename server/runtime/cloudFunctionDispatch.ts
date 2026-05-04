export interface CloudFunctionEvent {
  action?: string;
  data?: unknown;
}

type CloudFunctionService = Record<string, unknown>;

export async function dispatchCloudFunction(
  service: CloudFunctionService,
  event: CloudFunctionEvent
): Promise<unknown> {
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
