import type { ApiRequestMeta } from "./api.types.js";

export interface AnalyticsTrackRequest {
  meta: ApiRequestMeta;
  eventId: string;
  eventName:
    | "forge_enter"
    | "forge_choice"
    | "forge_complete"
    | "share_card"
    | "pay_create"
    | "pay_callback";
  params: Record<string, string | number | boolean>;
}

export interface AnalyticsEvent {
  eventId: string;
  roleId: string;
  eventName: AnalyticsTrackRequest["eventName"];
  params: AnalyticsTrackRequest["params"];
  createdAt: number;
}

export interface AnalyticsTrackResponse {
  accepted: boolean;
  event: AnalyticsEvent;
}
