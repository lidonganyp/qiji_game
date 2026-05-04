import type { ApiRequestMeta } from "./api.types.js";

export interface ShareGenerateRequest {
  meta: ApiRequestMeta;
  templateId: string;
  targetId: string;
  params: Record<string, string | number>;
}

export interface ShareGenerateResponse {
  shareId: string;
  templateId: string;
  shareType: "equipment" | "refine" | "boss_first_kill" | "weekly_report" | "season";
  title: string;
  body: string;
  allowedChannels: string[];
  expiresAt: number;
}
