import type { ApiResult } from "../../shared/types/api.types.js";
import type {
  AnalyticsEvent,
  AnalyticsTrackRequest,
  AnalyticsTrackResponse
} from "../../shared/types/analytics.types.js";

export class AnalyticsCollector {
  private readonly events = new Map<string, AnalyticsEvent>();

  track(request: AnalyticsTrackRequest): ApiResult<AnalyticsTrackResponse> {
    const existing = this.events.get(request.eventId);
    if (existing) {
      return {
        ok: true,
        data: {
          accepted: false,
          event: { ...existing, params: { ...existing.params } }
        }
      };
    }

    const event: AnalyticsEvent = {
      eventId: request.eventId,
      roleId: request.meta.roleId,
      eventName: request.eventName,
      params: { ...request.params },
      createdAt: request.meta.timestamp
    };
    this.events.set(request.eventId, event);

    return {
      ok: true,
      data: {
        accepted: true,
        event: { ...event, params: { ...event.params } }
      }
    };
  }

  list(): AnalyticsEvent[] {
    return [...this.events.values()].map((event) => ({
      ...event,
      params: { ...event.params }
    }));
  }
}
