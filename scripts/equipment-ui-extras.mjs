/**
 * P0 品质九宫格框、空槽剪影、卓越徽记、套装纹章与预览图（全部原创程序像素绘制）。
 */
import { Pix, OL, hex, mix, rgba } from './pixel-pix.mjs';
import { E_POOL } from '../packages/shared/src/config/data.js';

export const SLOT_KEYS = ['weapon', 'armor', 'helmet', 'gloves', 'boots', 'leggings', 'ring', 'necklace'];

function silhouetteStyle(p) {
  const out = new Pix(p.w, p.h);
  for (let y = 0; y < p.h; y++) {
    const t = y / Math.max(1, p.h - 1);
    for (let x = 0; x < p.w; x++) {
      const i = (y * p.w + x) * 4;
      if (p.data[i + 3] > 0) {
        const c = mix(hex('#8896AD'), hex('#5B677C'), t);
        out.data[i] = c[0];
        out.data[i + 1] = c[1];
        out.data[i + 2] = c[2];
        out.data[i + 3] = 165;
      }
    }
  }
  // 暗色剪影外轮廓
  const base = Buffer.from(out.data);
  for (let y = 0; y < out.h; y++) {
    for (let x = 0; x < out.w; x++) {
      const i = (y * out.w + x) * 4;
      if (base[i + 3] > 20) continue;
      const near =
        (x > 0 && base[i - 4 + 3] > 50) || (x < out.w - 1 && base[i + 4 + 3] > 50) ||
        (y > 0 && base[i - out.w * 4 + 3] > 50) || (y < out.h - 1 && base[i + out.w * 4 + 3] > 50);
      if (near) {
        out.data[i] = 24; out.data[i + 1] = 28; out.data[i + 2] = 40; out.data[i + 3] = 195;
      }
    }
  }
  return out;
}

export function buildSlotEmptyIcons() {
  const map = {};
  // 武器：简洁剑形
  map.weapon = new Pix(32, 32);
  map.weapon.poly([[16, 3], [19, 7], [19, 20], [13, 20], [13, 7]], rgba(255, 255, 255, 255));
  map.weapon.rect(10, 20, 12, 2, rgba(255, 255, 255, 255));
  map.weapon.rect(14, 22, 4, 6, rgba(255, 255, 255, 255));
  // 铠甲
  map.armor = new Pix(32, 32);
  map.armor.poly([[11, 5], [21, 5], [26, 8], [28, 13], [24, 15], [23, 27], [9, 27], [8, 15], [4, 13], [6, 8]], rgba(255, 255, 255, 255));
  // 头盔
  map.helmet = new Pix(32, 32);
  map.helmet.poly([[7, 26], [7, 12], [10, 6], [16, 4], [22, 6], [25, 12], [25, 26], [20, 26], [20, 18], [12, 18], [12, 26]], rgba(255, 255, 255, 255));
  // 手套
  map.gloves = new Pix(32, 32);
  map.gloves.poly([[9, 28], [9, 14], [12, 8], [20, 8], [23, 12], [23, 28]], rgba(255, 255, 255, 255));
  map.gloves.poly([[9, 18], [4, 14], [3, 17], [8, 23]], rgba(255, 255, 255, 255));
  // 靴子
  map.boots = new Pix(32, 32);
  map.boots.poly([[10, 4], [21, 4], [21, 19], [27, 22], [27, 27], [9, 27]], rgba(255, 255, 255, 255));
  // 护腿
  map.leggings = new Pix(32, 32);
  map.leggings.poly([[10, 4], [22, 4], [23, 15], [21, 29], [11, 29], [9, 15]], rgba(255, 255, 255, 255));
  // 戒指
  map.ring = new Pix(32, 32);
  map.ring.ringEllipse(16, 20, 10, 9, 3.8, rgba(255, 255, 255, 255));
  map.ring.fillEllipse(16, 10, 4.5, 4.5, rgba(255, 255, 255, 255));
  // 项链
  map.necklace = new Pix(32, 32);
  map.necklace = new Pix(32, 32);
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    map.necklace.fillEllipse(16 - 10 + t * 20, 5 + Math.sin(t * Math.PI) * 10, 1.6, 1.6, rgba(255, 255, 255, 255));
  }
  map.necklace.poly([[16, 16], [21, 22], [16, 28], [11, 22]], rgba(255, 255, 255, 255));

  const out = {};
  for (const slot of SLOT_KEYS) out[`slot/${slot}`] = silhouetteStyle(map[slot]);
  return out;
}

/**
 * 九宫格品质框（48×48，切边 12）：所有非均匀装饰严格放在 12×12 角区内，边中段保持纯直线，拉伸不变形。
 */
function drawQualityFrame(q) {
  const S = 48, slice = 12;
  const p = new Pix(S, S);
  const cfg = {
    white:  { outer: '#6C7484', main: '#AEB7C6', hi: '#EEF3FA', inner: '#7D8798', gem: '#DDE5F0' },
    green:  { outer: '#1B4A30', main: '#46B96E', hi: '#9AF0BA', inner: '#2E8B54', gem: '#6BE39A' },
    blue:   { outer: '#1B3C78', main: '#3E88F5', hi: '#A5D6FF', inner: '#2B64B8', gem: '#5EB5FF' },
    purple: { outer: '#3B1E68', main: '#9B52F2', hi: '#E0B8FF', inner: '#6D35B8', gem: '#B46CFF' },
    orange: { outer: '#5C2B10', main: '#E8962E', hi: '#FFE08A', inner: '#C4651E', gem: '#FFBF3C' },
  }[q];
  const outer = hex(cfg.outer), main = hex(cfg.main), hi = hex(cfg.hi), inner = hex(cfg.inner);

  // 切角外框（0..1 外缘暗线、2..3 主框、4 高光细线）
  const edge = (inset, thick, c) => {
    for (let i = inset; i < S - inset; i++) {
      // 角部 45° 斜切外轮廓
      if (i - inset < 2 || S - 1 - inset - i < 2) continue;
      p.rect(i, inset, 1, thick, c);
      p.rect(i, S - inset - thick, 1, thick, c);
      p.rect(inset, i, thick, 1, c);
      p.rect(S - inset - thick, i, thick, 1, c);
    }
  };
  edge(0, 1, hex('#12111B'));
  edge(1, 1, outer);
  edge(2, 1, main);
  edge(3, 1, hi);
  edge(5, 1, inner);
  // 四角斜切连接带与角饰（全部位于 0..11 角区）
  [[0, 0, 1, 1], [S - 1, 0, -1, 1], [0, S - 1, 1, -1], [S - 1, S - 1, -1, -1]].forEach(([cx, cy, sx, sy]) => {
    for (let k = 1; k <= 10; k++) {
      p.setPx(cx + sx * k, cy + sy * 1, main);
      p.setPx(cx + sx * 1, cy + sy * k, main);
      p.setPx(cx + sx * k, cy + sy * k, k < 8 ? main : outer);
    }
    // 角部菱形铆钉/宝石（中心在 8,8 偏移处，最远不超出 11）
    const gx = cx + sx * 8, gy = cy + sy * 8;
    p.gem(gx, gy, 2.2, 2.2, cfg.gem, true);
    // 角内侧小折线点缀
    p.line(cx + sx * 4, cy + sy * 7, cx + sx * 7, cy + sy * 7, hi, 1);
    p.line(cx + sx * 7, cy + sy * 4, cx + sx * 7, cy + sy * 7, hi, 1);
  });
  void slice;
  return p;
}

/** 装备详情卡九宫格底框（64×64，切边 18）：黑铁金角华丽框，中心透明（底衬由卡片 CSS/容器提供） */
function drawCardFrame() {
  const S = 64;
  const p = new Pix(S, S);
  const gold = hex('#D8AA48'), goldL = hex('#F8E2A0'), goldD = hex('#8C6222'), iron = hex('#2B2633');
  for (let i = 18; i < S - 18; i++) {
    p.rect(i, 0, 1, 2, iron);
    p.rect(i, 2, 1, 1, gold);
    p.rect(i, 3, 1, 1, goldL);
    p.rect(i, 4, 1, 1, goldD);
    p.rect(i, 5, 1, 1, iron);
    p.rect(i, 6, 1, 1, hex('#B88C38'));
    p.rect(i, S - 2, 1, 2, iron);
    p.rect(i, S - 4, 1, 2, gold);
    p.rect(i, S - 7, 1, 1, iron);
    p.rect(0, i, 2, 1, iron);
    p.rect(2, i, 1, 1, gold);
    p.rect(3, i, 1, 1, goldL);
    p.rect(4, i, 1, 1, goldD);
    p.rect(6, i, 1, 1, hex('#B88C38'));
    p.rect(S - 2, i, 2, 1, iron);
    p.rect(S - 4, i, 2, 1, gold);
    p.rect(S - 7, i, 1, 1, iron);
  }
  // 四角哥特尖拱金角花（严格限制在 0..17 角区）
  [[0, 0, 1, 1], [S - 1, 0, -1, 1], [0, S - 1, 1, -1], [S - 1, S - 1, -1, -1]].forEach(([ox, oy, sx, sy]) => {
    const X = d => ox + sx * d;
    const Y = d => oy + sy * d;
    p.poly([[X(0), Y(0)], [X(17), Y(0)], [X(12), Y(4)], [X(6), Y(6)], [X(4), Y(12)], [X(0), Y(17)]], goldD, hex('#4E3412'));
    p.poly([[X(1), Y(1)], [X(14), Y(1)], [X(5), Y(5)], [X(1), Y(14)]], gold, goldL);
    p.outline(OL);
    p.gem(X(9), Y(9), 2.8, 2.8, '#E0482E', true);
  });
  return p;
}

export function buildQualityAndCardFrames() {
  const frames = {};
  for (const q of ['white', 'green', 'blue', 'purple', 'orange']) {
    frames[`qframe/${q}`] = drawQualityFrame(q);
  }
  frames['qframe/card'] = drawCardFrame();
  return frames;
}

function drawMedallion(p, cx, cy, r, rimHex) {
  p.fillEllipse(cx, cy, r, r, hex('#151722'));
  p.ringEllipse(cx, cy, r - 0.3, r - 0.3, 1.4, hex(rimHex));
  p.outline(OL);
}

export function buildBadgeAndSetIcons() {
  const out = {};

  // 卓越徽记：翡翠四芒星钻 + 金爪托（16×16）
  {
    const p = new Pix(16, 16);
    p.star4(8, 8, 7.2, hex('#D8AA48'));
    p.outline(OL);
    p.gem(8, 8, 4.4, 5.8, '#2CF0A0', true);
    p.star4(8, 8, 3.4, hex('#C4FFEA'));
    out['badge/excellent'] = p;
  }

  // 勇者青铜：圆盾雷纹（铜金 + 铜绿）
  {
    const p = new Pix(16, 16);
    drawMedallion(p, 8, 8, 7.2, '#D9A552');
    p.poly([[8, 3], [12, 5], [11.5, 10], [8, 13], [4.5, 10], [4, 5]], hex('#D9A552'), hex('#8E5C28'));
    p.rect(7, 5, 2, 6, hex('#4FD1A5'));
    p.rect(5, 6, 6, 1, hex('#F7DC96'));
    p.outline(OL);
    out['set/bronze_valor'] = p;
  }

  // 精钢：交叉双钢脊 + 紫晶核
  {
    const p = new Pix(16, 16);
    drawMedallion(p, 8, 8, 7.2, '#B8C7DE');
    p.poly([[3, 3], [5, 2], [12, 12], [13, 13], [11, 13], [10, 11]], hex('#EAF2FF'));
    p.poly([[13, 3], [11, 2], [4, 12], [3, 13], [5, 13], [6, 11]], hex('#B4C5DE'));
    p.outline(OL);
    p.gem(8, 8, 2.1, 2.1, '#B46CFF', true);
    out['set/steel_guard'] = p;
  }

  // 龙王之怒：三簇熔焰火冠
  {
    const p = new Pix(16, 16);
    drawMedallion(p, 8, 8, 7.2, '#E8962E');
    p.poly([[3, 11], [3, 5], [6, 8], [8, 2], [10, 8], [13, 5], [13, 11], [10, 13], [6, 13]], hex('#E85A22'));
    p.poly([[5, 11], [5, 8], [7, 10], [8, 5], [10, 10], [11, 8], [11, 11]], hex('#FFD25C'));
    out['set/dragon_wrath'] = p;
  }

  // 不灭至尊：日蚀圆环 + 四芒白金星冠
  {
    const p = new Pix(16, 16);
    drawMedallion(p, 8, 8, 7.2, '#E6BE5C');
    p.ringEllipse(8, 8, 4.6, 4.6, 1.4, hex('#E8C25E'));
    p.star4(8, 8, 5.4, hex('#D8AA48'));
    p.gem(8, 8, 2.6, 2.6, '#FFF6DC', true);
    out['set/immortal_sovereign'] = p;
  }

  return out;
}

export function buildP0Preview(atlasFrames, equipMap) {
  const cols = 7, cellW = 176, cellH = 204;
  const gridTop = 62;
  const gridBottom = gridTop + Math.ceil(E_POOL.length / cols) * cellH;
  const W = cols * cellW + 32;
  const H = gridBottom + 420;
  const p = new Pix(W, H);

  // 深铁背景 + 细网格
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const c = mix(hex('#171B28'), hex('#0D1018'), y / H);
      p.setPx(x, y, c);
      if (x % 32 === 0 || y % 32 === 0) p.setPx(x, y, hex('#1E2433'));
    }
  }
  p.text('QJI ORIGINAL EQUIPMENT ICONS - P0', 24, 18, hex('#F3D27A'), 2);
  p.text('42 ITEM ICONS AT 3X + QUALITY NINE-SLICE FRAMES (48X48, SLICE 12)', 24, 40, hex('#A8B4CC'), 1);

  const drawIconInFrame = (iconCanvas, q, setId, ox, oy) => {
    const frame = atlasFrames[`qframe/${q}`];
    frame.blitScaled(p, ox, oy, 3);
    iconCanvas.blitScaled(p, ox + 24, oy + 24, 3);
    if (setId) {
      const badge = atlasFrames[`set/${setId}`];
      badge.blitScaled(p, ox + 144 - 34, oy + 144 - 34, 2);
    }
  };

  E_POOL.forEach((item, idx) => {
    const col = idx % cols, row = Math.floor(idx / cols);
    const cx = 16 + col * cellW, cy = gridTop + row * cellH;
    p.rect(cx + 4, cy + 2, cellW - 8, cellH - 10, hex('#202636'));
    p.rect(cx + 4, cy + 2, cellW - 8, 1, hex('#343D54'));
    drawIconInFrame(atlasFrames[equipMap[item.baseId]], item.quality, item.setId, cx + 14, cy + 10);
    p.text(`#${String(idx + 1).padStart(2, '0')}`, cx + 14, cy + 160, hex('#F0D27A'), 1);
    p.text(item.baseId, cx + 14, cy + 173, hex('#E6ECF8'), 1);
    p.text(`${item.quality}${item.setId ? ' / ' + item.setId : ''}`, cx + 14, cy + 186, hex('#8F9BB5'), 1);
  });

  // 底部：空槽剪影、纹章放大与组合示例
  const secY = gridBottom + 18;
  p.text('SLOT SILHOUETTES (SLOT/*)', 24, secY, hex('#A8B4CC'), 2);
  SLOT_KEYS.forEach((s, i) => {
    const x = 24 + i * 72, y = secY + 26;
    p.rect(x - 6, y - 6, 108, 108, hex('#222838'));
    atlasFrames[`slot/${s}`].blitScaled(p, x, y, 3);
    p.text(s, x - 2, y + 108, hex('#B8C4DC'), 1);
  });

  // 右侧展示徽章放大
  const badgeX = 640;
  p.text('BADGES (16X16 AT 6X)', badgeX, secY, hex('#A8B4CC'), 2);
  ['badge/excellent', 'set/bronze_valor', 'set/steel_guard', 'set/dragon_wrath', 'set/immortal_sovereign'].forEach((k, i) => {
    const x = badgeX + i * 108, y = secY + 26;
    p.rect(x - 4, y - 4, 104, 104, hex('#202636'));
    atlasFrames[k].blitScaled(p, x, y, 6);
  });

  // 组合示例：品质框 + 图标 + 卓越徽记 + 套装纹章 + 卡片框
  const demoY = secY + 195;
  p.text('LAYERING DEMO (EXCELLENT + SET BADGE) & CARD FRAME QFRAME/CARD', 24, demoY, hex('#F3D27A'), 1);
  const demos = [
    ['wpn_steel_guard_greatsword', 'purple'],
    ['wpn_dragon_wrath_sword', 'orange'],
    ['arm_immortal_sovereign_armor', 'orange'],
    ['hlm_bronze_valor_helm', 'blue'],
  ];
  demos.forEach(([id, q], i) => {
    const x = 24 + i * 176, y = demoY + 18;
    const item = E_POOL.find(e => e.baseId === id);
    drawIconInFrame(atlasFrames[equipMap[id]], q, item.setId, x, y);
    atlasFrames['badge/excellent'].blitScaled(p, x + 114, y + 6, 2);
    p.text('+9', x + 16, y + 16, hex('#7CD8FF'), 2);
    p.text(`+9 ${id.split('_').slice(0, 2).join('_')}`, x + 4, y + 154, hex('#6FFFC2'), 1);
  });

  // qframe/card 以九宫格方式放大到 220×260 演示（角不拉伸）
  const cardX = 820, cardY = demoY + 10, cardW = 240, cardH = 280, slice = 18;
  const cardFrame = atlasFrames['qframe/card'];
  const drawNine = (src, dx, dy, dw, dh, sl, dst) => {
    for (let y = 0; y < dh; y++) {
      for (let x = 0; x < dw; x++) {
        const sx = x < sl ? x : x >= dw - sl ? src.w - (dw - x) : sl + Math.floor(((x - sl) / (dw - sl * 2)) * (src.w - sl * 2));
        const sy = y < sl ? y : y >= dh - sl ? src.h - (dh - y) : sl + Math.floor(((y - sl) / (dh - sl * 2)) * (src.h - sl * 2));
        const i = (sy * src.w + sx) * 4;
        if (src.data[i + 3] === 0) continue;
        dst.setPx(dx + x, dy + y, [src.data[i], src.data[i + 1], src.data[i + 2], src.data[i + 3]]);
      }
    }
  };
  drawNine(cardFrame, cardX, cardY, cardW, cardH, slice, p);
  p.text('CARD FRAME (9-SLICE 18PX)', cardX + 8, cardY + cardH + 12, hex('#F3D27A'), 1);

  return { name: 'equipment-p0-preview.png', canvas: p };
}
