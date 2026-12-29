import { QUALITY, SLOT_LABELS } from '@qiji/shared/config/constants.js';
import { AFFIX_META, E_POOL, EQUIP_SETS, formatAffix } from '@qiji/shared/config/data.js';

/** 装备 UI 纯函数：只读 manifest / 服务端快照，不重算任何数值（便于单测直接导入） */
export const SLOT_ORDER = ['weapon', 'armor', 'helmet', 'gloves', 'boots', 'leggings', 'ring', 'necklace'];

const toHexColor = (num, fallback = '#d8d8d8') => {
  const n = Number(num);
  if (!Number.isFinite(n)) return fallback;
  return `#${n.toString(16).padStart(6, '0')}`;
};

export function qualityColor(quality, fallback = '#d8d8d8') {
  return toHexColor(QUALITY[quality]?.color, fallback);
}

export function qualityLabel(quality) {
  return QUALITY[quality]?.label || quality || '';
}

export function excellentTheme(manifest) {
  return manifest?.ui?.equipment?.excellentTheme || {
    grade: 'excellent',
    badgeFrame: 'badge/excellent',
    badgeSize: 16,
    namePrefix: '卓越·',
    accentColor: '#44ff88',
  };
}

export function isExcellentItem(item, manifest) {
  if (!item) return false;
  const theme = excellentTheme(manifest);
  return item.grade === (theme.grade || 'excellent') || item.grade === 'excellent';
}

export function displayItemName(item, manifest) {
  if (!item) return '';
  const baseName = item.name || '';
  if (!isExcellentItem(item, manifest)) return baseName;
  const prefix = excellentTheme(manifest).namePrefix || '';
  return baseName.startsWith(prefix) ? baseName : `${prefix}${baseName}`;
}

export function itemNameColor(item, manifest) {
  if (!item) return '#d8d8d8';
  if (isExcellentItem(item, manifest)) return excellentTheme(manifest).accentColor || '#44ff88';
  return qualityColor(item.quality);
}

export function equipFrameOf(item, manifest) {
  if (!item) return null;
  const equip = manifest?.ui?.equipment;
  if (equip?.baseIdToFrame && item.baseId && equip.baseIdToFrame[item.baseId]) {
    return equip.baseIdToFrame[item.baseId];
  }
  // 旧存档缺 baseId 时回退到槽位通用图标（manifest.ui.icons.names）
  const icons = manifest?.ui?.icons;
  if (icons?.names?.includes(item.slot)) return item.slot;
  return null;
}

export function qualityFrameOf(item, manifest) {
  const q = item?.quality;
  return manifest?.ui?.equipment?.qualityFrames?.[q] || null;
}

export function slotEmptyFrameOf(slot, manifest) {
  return manifest?.ui?.equipment?.slotEmptyFrames?.[slot] || null;
}

export function excellentBadgeFrame(manifest) {
  return excellentTheme(manifest).badgeFrame || 'badge/excellent';
}

export function setIdOf(item) {
  if (!item) return null;
  if (item.setId) return item.setId;
  if (item.setName) {
    const found = Object.values(EQUIP_SETS).find(s => s.name === item.setName);
    if (found) return found.id;
  }
  return null;
}

export function setMetaOf(setId, manifest) {
  if (!setId) return null;
  const meta = manifest?.ui?.equipment?.setMeta?.[setId];
  const set = EQUIP_SETS[setId];
  if (!meta && !set) return null;
  const tiers = meta?.tiers || Object.keys(set?.bonus || {}).map(Number).sort((a, b) => a - b);
  return {
    setId,
    name: meta?.name || set?.name || setId,
    icon: meta?.icon || set?.icon || '',
    frame: meta?.frame || `set/${setId}`,
    tiers,
  };
}

export function setCrestFrameOf(item, manifest) {
  const setId = setIdOf(item);
  if (!setId) return null;
  return setMetaOf(setId, manifest)?.frame || null;
}

/** 强化发光分档：+7~9 蓝（逐级增强）、+10~12 金、+13~15 彩 */
export function refineTier(refineLevel) {
  const level = Math.max(0, Math.min(15, Math.floor(Number(refineLevel) || 0)));
  if (level >= 13) return { tier: 'prism', level, step: level - 12, className: `refine-prism refine-step-${level - 12}` };
  if (level >= 10) return { tier: 'gold', level, step: level - 9, className: `refine-gold refine-step-${level - 9}` };
  if (level >= 7) return { tier: 'blue', level, step: level - 6, className: `refine-blue refine-blue-${level}` };
  return { tier: 'none', level, step: 0, className: '' };
}

export function refineLabel(item) {
  const lv = Math.floor(Number(item?.refineLevel) || 0);
  return lv > 0 ? `+${lv}` : '';
}

export function itemPower(item) {
  const raw = item?.power ?? item?.basePower;
  return Number.isFinite(Number(raw)) ? Number(raw) : 0;
}

export function itemBasePower(item) {
  const raw = item?.basePower ?? item?.power;
  return Number.isFinite(Number(raw)) ? Number(raw) : 0;
}

function isStructuredAffix(affix) {
  return !!affix && typeof affix === 'object' && !Array.isArray(affix);
}

/** 词条分区：结构化词条 → 卓越词条；字符串词条 → 普通词条；统一用 AFFIX_META 格式化 */
export function splitAffixes(item) {
  const normal = [];
  const excellent = [];
  (item?.affixes || []).forEach((affix) => {
    const text = formatAffix(affix);
    const key = isStructuredAffix(affix) ? String(affix.key || '') : null;
    const entry = {
      raw: affix,
      key,
      text,
      name: key ? (AFFIX_META[key]?.name || key) : text,
    };
    if (isStructuredAffix(affix)) excellent.push(entry);
    else normal.push(entry);
  });
  return { normal, excellent };
}

/** 套装件数与 2/4/6 档进度（只统计已穿戴，套装件数读 E_POOL 静态表） */
export function setProgress(equipment, setId, manifest) {
  const meta = setMetaOf(setId, manifest);
  if (!meta) return null;
  const count = (equipment || []).filter(it => it?.equipped && setIdOf(it) === setId).length;
  const total = E_POOL.filter(e => e.setId === setId).length;
  const set = EQUIP_SETS[setId];
  const tiers = meta.tiers.map(tier => ({
    tier,
    reached: count >= tier,
    desc: set?.bonus?.[tier]?.desc || '',
  }));
  return { ...meta, count, total, tiers };
}

/** 角色面板右侧：当前已穿戴涉及到的套装进度 */
export function setProgressList(equipment, manifest) {
  const ids = [];
  (equipment || []).forEach((item) => {
    if (!item?.equipped) return;
    const setId = setIdOf(item);
    if (setId && !ids.includes(setId)) ids.push(setId);
  });
  const order = Object.keys(EQUIP_SETS);
  ids.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return ids.map(id => setProgress(equipment, id, manifest)).filter(Boolean);
}

/** 对比 stats.activeSets 新旧，返回新激活的档位（首次无旧值时不触发） */
export function diffActiveSets(prev, next) {
  if (!Array.isArray(prev)) return [];
  const keyOf = (entry) => `${entry?.setId}:${entry?.required}`;
  const prevKeys = new Set(prev.filter(Boolean).map(keyOf));
  return (Array.isArray(next) ? next : [])
    .filter(Boolean)
    .filter(entry => entry.setId && !prevKeys.has(keyOf(entry)));
}

/** 掉落揭示类型：蓝/紫横幅；橙或卓越揭示卡；白/绿不揭示 */
export function lootRevealKind(item) {
  if (!item) return 'none';
  if (item.grade === 'excellent' || item.quality === 'orange') return 'card';
  if (item.quality === 'blue' || item.quality === 'purple') return 'banner';
  return 'none';
}

export function slotLabel(slot) {
  return SLOT_LABELS[slot] || slot || '';
}
