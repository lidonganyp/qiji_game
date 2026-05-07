import type { ShareGenerateRequest, ShareGenerateResponse } from "../types/share.types.js";
export type { ShareGenerateRequest, ShareGenerateResponse };

const SENSITIVE_WORDS = ["正版", "复刻", "MU", "奇迹", "官方", "授权", "独家"];

const SHARE_TEMPLATES: Record<
  string,
  {
    shareType: ShareGenerateResponse["shareType"];
    titleTemplate: string;
    bodyTemplate: string;
    allowedChannels: string[];
  }
> = {
  equipment_drop: {
    shareType: "equipment",
    titleTemplate: "【{itemName}】横空出世！",
    bodyTemplate: "在玄铁熔炉中获得了 {itemName}，品质 {quality}，战力 +{battleScore}",
    allowedChannels: ["wechat", "timeline"],
  },
  refine_success: {
    shareType: "refine",
    titleTemplate: "淬炼 +{refineLevel} 成功！",
    bodyTemplate: "{itemName} 成功淬炼至 +{refineLevel}，全服为之震动！",
    allowedChannels: ["wechat", "timeline"],
  },
  boss_first_kill: {
    shareType: "boss_first_kill",
    titleTemplate: "首杀！{bossName} 已被征服",
    bodyTemplate: "{playerName} 率领队伍首杀 {bossName}，伤害排名第 {rank}",
    allowedChannels: ["wechat", "timeline", "group"],
  },
  weekly_report: {
    shareType: "weekly_report",
    titleTemplate: "{playerName} 的周报",
    bodyTemplate:
      "本周获得 {orangeCount} 件橙装，战力提升 {battleScoreGain}，副本通关 {dungeonClears} 次",
    allowedChannels: ["wechat", "timeline"],
  },
  season_report: {
    shareType: "season",
    titleTemplate: "赛季结算 - {playerName}",
    bodyTemplate: "赛季排名第 {rank}，获得称号 {title}",
    allowedChannels: ["wechat", "timeline", "group"],
  },
};

export function getShareTemplate(templateId: string) {
  return SHARE_TEMPLATES[templateId] ?? null;
}

export function getAllowedChannels(templateId: string): string[] {
  return SHARE_TEMPLATES[templateId]?.allowedChannels ?? [];
}

export function filterSensitiveWords(text: string): string {
  let filtered = text;
  for (const word of SENSITIVE_WORDS) {
    while (filtered.includes(word)) {
      filtered = filtered.replace(word, "*".repeat(word.length));
    }
  }
  return filtered;
}

export function validateShareContent(
  title: string,
  body: string,
): { valid: boolean; reason?: string } {
  if (title.length === 0 || title.length > 64) {
    return { valid: false, reason: "title_length_invalid" };
  }
  if (body.length === 0 || body.length > 256) {
    return { valid: false, reason: "body_length_invalid" };
  }

  const filteredTitle = filterSensitiveWords(title);
  const filteredBody = filterSensitiveWords(body);

  if (filteredTitle !== title || filteredBody !== body) {
    return { valid: false, reason: "contains_sensitive_words" };
  }

  return { valid: true };
}

export function generateShareContent(
  templateId: string,
  params: Record<string, string | number>,
): { title: string; body: string } | null {
  const template = SHARE_TEMPLATES[templateId];
  if (!template) return null;

  let title = template.titleTemplate;
  let body = template.bodyTemplate;

  for (const [key, value] of Object.entries(params)) {
    const placeholder = `{${key}}`;
    title = title.replace(
      new RegExp(placeholder.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"),
      String(value),
    );
    body = body.replace(
      new RegExp(placeholder.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"),
      String(value),
    );
  }

  title = filterSensitiveWords(title);
  body = filterSensitiveWords(body);

  return { title, body };
}

export function createShareResponse(
  request: ShareGenerateRequest,
  shareId: string,
  nowMs: number = request.meta.timestamp,
): ShareGenerateResponse | null {
  const template = SHARE_TEMPLATES[request.templateId];
  if (!template) return null;

  const content = generateShareContent(request.templateId, request.params);
  if (!content) return null;

  const validation = validateShareContent(content.title, content.body);
  if (!validation.valid) return null;

  return {
    shareId,
    templateId: request.templateId,
    shareType: template.shareType,
    title: content.title,
    body: content.body,
    allowedChannels: template.allowedChannels,
    expiresAt: nowMs + 7 * 24 * 60 * 60 * 1000,
  };
}
