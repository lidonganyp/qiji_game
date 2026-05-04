export interface ApiRequestMeta {
  requestId: string;
  roleId: string;
  configVersion: string;
  timestamp: number;
  nonce: string;
}

export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  errorCode?: string;
  messageKey?: string;
}

