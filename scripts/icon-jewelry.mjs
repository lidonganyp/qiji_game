/**
 * P0 戒指与项链图标（8 件，32×32，原创剪影）。
 */
import { Pix, OL, hex } from './pixel-pix.mjs';

function drawBand(p, cx, cy, rx, ry, thickness, cMain, cHi, cDark) {
  const t = new Pix(p.w, p.h);
  t.ringEllipse(cx, cy, rx, ry, thickness, cMain);
  // 上左高光弧、下右暗面弧
  for (let a = -165; a <= -25; a += 4) {
    const rad = (a * Math.PI) / 180;
    t.fillEllipse(cx + Math.cos(rad) * (rx - thickness / 2), cy + Math.sin(rad) * (ry - thickness / 2), 1.2, 1.2, cHi);
  }
  for (let a = 15; a <= 85; a += 5) {
    const rad = (a * Math.PI) / 180;
    t.fillEllipse(cx + Math.cos(rad) * (rx - thickness / 2), cy + Math.sin(rad) * (ry - thickness / 2), 1.2, 1.2, cDark);
  }
  t.outline(OL);
  t.blitTo(p, 0, 0);
}

function drawChain(p, cx, topY, spread, depth, cLink, cHi) {
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0..1 左到右
    const x = cx - spread + t * spread * 2;
    const y = topY + Math.sin(t * Math.PI) * depth;
    p.fillEllipse(x, y, i % 2 ? 1.5 : 1.1, i % 2 ? 1.5 : 1.1, i % 2 ? cHi : cLink);
  }
  // 再描一遍深色链底让链节清晰
  const t = new Pix(p.w, p.h);
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    t.fillEllipse(cx - spread + u * spread * 2, topY + Math.sin(u * Math.PI) * depth, i % 2 ? 1.5 : 1.1, i % 2 ? 1.5 : 1.1, i % 2 ? cHi : cLink);
  }
  t.outline(OL);
  t.blitTo(p, 0, 0);
}

export function buildJewelryIcons() {
  const out = {};

  // ===== 戒指 =====
  out.rng_copper_ring = new Pix(32, 32);
  {
    const p = out.rng_copper_ring;
    drawBand(p, 16, 18.5, 11, 10.5, 3.6, hex('#C77E46'), hex('#F2B77A'), hex('#7A4324'));
    p.rect(12, 3, 8, 6, hex('#B86E38'));
    p.rect(13, 4, 6, 4, hex('#E69F62'));
    p.setPx(15, 6, hex('#7A4324'));
    p.setPx(16, 6, hex('#7A4324'));
    p.outline(OL);
  }

  out.rng_silver_ring = new Pix(32, 32);
  {
    const p = out.rng_silver_ring;
    drawBand(p, 16, 19, 10.5, 10, 3.2, hex('#CFDCEE'), hex('#FFFFFF'), hex('#73849E'));
    p.rect(11, 8, 2, 4, hex('#CFDCEE'));
    p.rect(19, 8, 2, 4, hex('#CFDCEE'));
    p.outline(OL);
    p.gem(16, 7.5, 4.6, 5.2, '#2ECB74', false);
  }

  out.rng_dragon_wrath_ring = new Pix(32, 32);
  {
    const p = out.rng_dragon_wrath_ring;
    drawBand(p, 16, 19.5, 10.5, 9.5, 3.8, hex('#D98A2E'), hex('#FFD068'), hex('#7E3218'));
    // 两侧小焰爪
    p.poly([[9, 11], [4, 8], [6, 13], [4, 14], [9, 15]], hex('#E09632'));
    p.poly([[23, 11], [28, 8], [26, 13], [28, 14], [23, 15]], hex('#E09632'));
    p.outline(OL);
    p.gem(16, 7.5, 5.4, 6.2, '#E8341E', false);
    p.fillEllipse(16, 7.5, 2, 2.4, hex('#FFB838'));
    p.setPx(15, 6, hex('#FFF2B8'));
    p.outline(OL);
  }

  out.rng_immortal_sovereign_ring = new Pix(32, 32);
  {
    const p = out.rng_immortal_sovereign_ring;
    drawBand(p, 16, 20, 10.5, 9.5, 3.6, hex('#C89A3E'), hex('#F4DA8A'), hex('#6E4E1B'));
    for (let a = 20; a <= 160; a += 28) {
      const r = (a * Math.PI) / 180;
      p.setPx(16 + Math.cos(r) * 9, 20 + Math.sin(r) * 8, hex('#FFF0B8'));
    }
    // 八角星芒戒托
    p.star4(16, 8, 9, hex('#D8AA48'));
    p.star4(16, 8, 7, hex('#F6DC92'));
    p.outline(OL);
    p.gem(16, 8, 4.2, 4.2, '#FFF6DC', true);
    p.star4(16, 8, 2.6, hex('#FFFFFF'));
  }

  // ===== 项链 =====
  out.nck_hemp_necklace = new Pix(32, 32);
  {
    const p = out.nck_hemp_necklace;
    drawChain(p, 16, 4.5, 10.5, 11, hex('#A8874E'), hex('#D8BA7A'));
    // 木珠隔珠
    [8, 24].forEach(x => p.fillEllipse(x, x === 8 ? 9 : 9, 2, 2, hex('#6B482C')));
    p.outline(OL);
    // 兽牙/骨坠（弯曲尖角）
    p.poly([[13, 14], [19, 14], [20, 19], [17, 27], [14, 29], [15, 23], [13, 18]], hex('#F0E8D4'), hex('#BFB298'));
    p.rect(13, 14, 6, 2, hex('#8B653D'));
    p.line(14, 16, 16, 25, hex('#FFFFFF'), 1);
    p.outline(OL);
  }

  out.nck_jade_necklace = new Pix(32, 32);
  {
    const p = out.nck_jade_necklace;
    drawChain(p, 16, 4, 10.5, 9.5, hex('#9EB0C8'), hex('#EEF6FF'));
    p.ringEllipse(16, 15, 2.5, 2.5, 1.2, hex('#D8E4F2'));
    p.outline(OL);
    // 银托水滴翡翠
    p.poly([[16, 16], [22, 23], [20, 28], [12, 28], [10, 23]], hex('#D0DCEE'), hex('#8798B0'));
    p.outline(OL);
    p.gem(16, 23.5, 4.4, 5.4, '#2CC871', false);
  }

  out.nck_dragon_wrath_necklace = new Pix(32, 32);
  {
    const p = out.nck_dragon_wrath_necklace;
    drawChain(p, 16, 4, 10.5, 9, hex('#B86922'), hex('#F6B644'));
    // 三簇金焰外框
    p.poly([[9, 18], [8, 13], [12, 16], [13, 12], [16, 15], [19, 12], [20, 16], [24, 13], [23, 18], [20, 28], [12, 28]], hex('#E08A28'), hex('#8E3E1A'));
    p.poly([[11, 19], [13, 16], [16, 17], [19, 16], [21, 19], [19, 26], [13, 26]], hex('#FFC44D'));
    p.outline(OL);
    p.gem(16, 21, 3.6, 4.6, '#E8381E', true);
    p.setPx(15, 20, hex('#FFD36B'));
    p.setPx(16, 20, hex('#FFD36B'));
  }

  out.nck_immortal_sovereign_necklace = new Pix(32, 32);
  {
    const p = out.nck_immortal_sovereign_necklace;
    drawChain(p, 16, 4, 10.5, 9, hex('#A88236'), hex('#F6DC8E'));
    // 日冕圣轮吊坠
    const cx = 16, cy = 22;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const r0 = 5.8, r1 = i % 2 ? 7.8 : 9;
      p.line(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, hex('#E2B852'), 1);
    }
    p.fillEllipse(cx, cy, 6, 6, hex('#D6A646'));
    p.fillEllipse(cx, cy, 4.4, 4.4, hex('#FFF4D8'));
    p.outline(OL);
    p.gem(16, 22, 2.8, 2.8, '#FFFBE8', true);
    p.star4(16, 22, 2, hex('#FFFFFF'));
  }

  return out;
}
