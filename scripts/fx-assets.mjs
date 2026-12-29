/**
 * P1 掉落光柱/光环、星点粒子与 6 帧特效精灵表（64×64，15fps，ADD 加色混合设计）。
 */
import { Pix, hex, mix, rgba, hash01 } from './pixel-pix.mjs';

const PILLAR_PALETTES = {
  blue:   { outer: hex('#1E5BE0'), mid: hex('#3D9BFF'), core: hex('#BFEFFF') },
  purple: { outer: hex('#6B24C8'), mid: hex('#B45CFF'), core: hex('#F4DAFF') },
  orange: { outer: hex('#D94E14'), mid: hex('#FFA63B'), core: hex('#FFF4C8') },
};

function buildPillar(kind) {
  const W = 32, H = 64;
  const p = new Pix(W, H);
  const pal = PILLAR_PALETTES[kind];
  for (let y = 0; y < H; y++) {
    const vEnv = Math.pow(Math.sin((Math.PI * (y + 0.5)) / H), 0.55);
    for (let x = 0; x < W; x++) {
      const dx = x - 15.5;
      const core = Math.exp(-Math.pow(dx / 2.1, 2));
      const mid = Math.exp(-Math.pow(dx / 5.6, 2));
      const wide = Math.exp(-Math.pow(dx / 11.5, 2));
      // 内部纵向能量丝缕
      const filament = (Math.abs(dx + 3) < 0.8 || Math.abs(dx - 4) < 0.7) && hash01(x, Math.floor(y / 3), 77) > 0.45 ? 0.32 : 0;
      const a = Math.min(0.96, (core * 0.72 + mid * 0.30 + wide * 0.12 + filament) * vEnv);
      const c1 = mix(pal.outer, pal.mid, Math.min(1, mid * 1.8));
      const c = mix(c1, pal.core, Math.min(1, core * 1.1));
      p.setPx(x, y, rgba(c[0], c[1], c[2], Math.round(a * 255)));
    }
  }
  // 光柱内悬浮的亮点
  for (let i = 0; i < 9; i++) {
    const mx = 11 + Math.floor(hash01(i, 3, 91) * 10);
    const my = 8 + Math.floor(hash01(i, 7, 91) * 46);
    p.setPx(mx, my, pal.core, 0.85);
  }
  return p;
}

function buildGroundRing(kind) {
  const p = new Pix(32, 32);
  const pal = PILLAR_PALETTES[kind];
  // 外圈柔光晕环
  p.ringEllipse(16, 16, 14, 6.4, 2.2, rgba(pal.outer[0], pal.outer[1], pal.outer[2], 70));
  // 主亮环
  p.ringEllipse(16, 16, 12.6, 5.6, 1.4, rgba(pal.mid[0], pal.mid[1], pal.mid[2], 230));
  // 内圈细环
  p.ringEllipse(16, 16, 8.5, 3.6, 0.8, rgba(pal.core[0], pal.core[1], pal.core[2], 95));
  // 8 颗亮点符文刻度
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rx = 16 + Math.cos(a) * 12.2;
    const ry = 16 + Math.sin(a) * 5.2;
    p.fillEllipse(rx, ry, 1.2, 0.9, pal.core);
  }
  return p;
}

function buildStarParticle() {
  const p = new Pix(8, 8);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const d = Math.hypot(x - 3.5, y - 3.5);
      const cross = (x === 3 || x === 4 || y === 3 || y === 4) && d <= 3.2;
      if (cross) p.setPx(x, y, [255, 252, 240, Math.round(255 - d * 30)]);
      else if (d < 3.4) p.setPx(x, y, [255, 246, 220, Math.round(90 - d * 22)]);
    }
  }
  return p;
}

function buildSparkParticle() {
  const p = new Pix(8, 8);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const d2 = Math.pow(x - 3.5, 2) + Math.pow(y - 3.5, 2);
      const a = Math.round(255 * Math.exp(-d2 / 2.8));
      if (a > 6) p.setPx(x, y, [255, 250, 236, a]);
    }
  }
  return p;
}

function buildStaticAuraRing() {
  const p = new Pix(64, 64);
  p.ringEllipse(32, 34, 28, 11.5, 2.4, [255, 236, 180, 55]);
  p.ringEllipse(32, 34, 26, 10.5, 1.4, [255, 248, 224, 190]);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const x = 32 + Math.cos(a) * 22;
    const y = 34 + Math.sin(a) * 9;
    p.rect(x, y, 2, 1, [255, 252, 236, 210]);
  }
  return p;
}

function drawRay(p, cx, cy, angle, r0, r1, halfW, alphaMul = 1) {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const px = -dy, py = dx;
  const x1 = cx + dx * r1, y1 = cy + dy * r1;
  const steps = Math.ceil(r1 - r0);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = r0 + (r1 - r0) * t;
    const w = halfW * (1 - t);
    for (let o = -w; o <= w; o += 0.5) {
      const x = cx + dx * r + px * o;
      const y = cy + dy * r + py * o;
      const edgeFade = 1 - Math.abs(o) / Math.max(0.5, w);
      const col = mix(hex('#FF8A24'), hex('#FFE59A'), t * 0.5 + edgeFade * 0.5);
      p.setPx(x, y, rgba(col[0], col[1], col[2], Math.round(230 * alphaMul * (0.4 + edgeFade * 0.6))));
    }
  }
  // 亮芯
  p.line(cx + dx * (r0 + 1), cy + dy * (r0 + 1), x1, y1, rgba(255, 244, 200, Math.round(200 * alphaMul)), 1);
}

function glowRing(p, cx, cy, r, alpha, thickness = 1.6) {
  for (let a = 0; a < 360; a += 1.5) {
    const rad = (a * Math.PI) / 180;
    p.fillEllipse(cx + Math.cos(rad) * r, cy + Math.sin(rad) * r, thickness * 0.6, thickness * 0.6, [255, 210, 100, Math.round(255 * alpha)]);
  }
}

export function buildBurstGoldSheet() {
  const sheet = new Pix(64 * 6, 64);
  const frames = [];
  for (let f = 0; f < 6; f++) {
    const p = new Pix(64, 64);
    const cx = 31.5, cy = 31.5;
    if (f === 0) {
      p.fillEllipse(cx, cy, 9, 9, [255, 170, 50, 120]);
      p.fillEllipse(cx, cy, 5, 5, [255, 244, 200, 255]);
      for (let i = 0; i < 8; i++) drawRay(p, cx, cy, (i * Math.PI) / 4, 4, 15, 2, 0.85);
      glowRing(p, cx, cy, 12, 0.75, 1.4);
    } else if (f === 1) {
      p.fillEllipse(cx, cy, 12, 12, [255, 160, 40, 110]);
      p.fillEllipse(cx, cy, 7, 7, [255, 240, 190, 250]);
      for (let i = 0; i < 12; i++) {
        const r1 = i % 2 ? 20 : 27;
        drawRay(p, cx, cy, (i * Math.PI) / 6, 7, r1, 2.6, 1);
      }
      glowRing(p, cx, cy, 19, 0.9, 1.8);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + 0.3;
        p.star4(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26, 2.6, hex('#FFD86B'));
      }
    } else if (f === 2) {
      p.fillEllipse(cx, cy, 13, 13, [255, 150, 35, 85]);
      for (let i = 0; i < 16; i++) {
        const r1 = i % 2 ? 24 : 31;
        drawRay(p, cx, cy, (i * Math.PI) / 8, 5, r1, i % 2 ? 1.8 : 2.8, 1);
      }
      glowRing(p, cx, cy, 25, 0.95, 2.2);
      glowRing(p, cx, cy, 20, 0.6, 1.2);
      p.gem(cx, cy, 4.5, 4.5, '#FFF4CC', true);
      [[-22, -22], [22, -22], [-22, 22], [22, 22]].forEach(([dx, dy]) => {
        drawStarAt(p, cx + dx, cy + dy, 5.2);
      });
      for (let i = 0; i < 14; i++) {
        const a = hash01(i, 1, 55) * Math.PI * 2;
        const rr = 24 + hash01(i, 2, 55) * 7;
        p.setPx(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, hex('#FFF0B0'));
      }
    } else if (f === 3) {
      for (let i = 0; i < 16; i++) {
        drawRay(p, cx, cy, (i * Math.PI) / 8 + 0.08, 12, i % 2 ? 23 : 28, 1.5, 0.5);
      }
      glowRing(p, cx, cy, 28.5, 0.62, 1.6);
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 + 0.2;
        drawStarAt(p, cx + Math.cos(a) * 25, cy + Math.sin(a) * 25, 2.8);
      }
    } else if (f === 4) {
      glowRing(p, cx, cy, 30.5, 0.32, 1.4);
      for (let i = 0; i < 16; i++) {
        const a = hash01(i, 5, 99) * Math.PI * 2;
        const rr = 18 + hash01(i, 6, 99) * 13;
        const s = new Pix(64, 64);
        s.fillEllipse(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr + 4, 1.2, 1.2, [255, 214, 110, 160]);
        s.blitTo(p, 0, 0);
      }
    } else {
      // 残光细弧
      for (let i = 0; i < 5; i++) {
        const a0 = i * 1.25 + 0.3;
        for (let t = 0; t < 0.5; t += 0.03) {
          p.setPx(cx + Math.cos(a0 + t) * 31, cy + Math.sin(a0 + t) * 31, [255, 206, 110, 70]);
        }
      }
    }
    frames.push(p);
    p.blitTo(sheet, f * 64, 0);
  }
  return { sheet, frames };
}

function drawStarAt(p, x, y, r) {
  p.poly([[x, y - r], [x + 1, y - 1], [x + r, y], [x + 1, y + 1], [x, y + r], [x - 1, y + 1], [x - r, y], [x - 1, y - 1]], hex('#FFE89E'));
  p.fillEllipse(x, y, 1.3, 1.3, hex('#FFFFFF'));
}

function runeEllipseRing(p, cx, cy, rx, alpha, runeCount, phase = 0) {
  const ry = rx * 0.42;
  p.ringEllipse(cx, cy, rx + 1.5, ry + 1, 2, [255, 230, 160, Math.round(60 * alpha)]);
  // 亮弧段（留出符文间隙）
  for (let i = 0; i < runeCount; i++) {
    const a0 = phase + (i * Math.PI * 2) / runeCount;
    const a1 = a0 + ((Math.PI * 2) / runeCount) * 0.72;
    for (let t = a0; t <= a1; t += 0.025) {
      p.setPx(cx + Math.cos(t) * rx, cy + Math.sin(t) * ry, [255, 250, 232, Math.round(240 * alpha)]);
      p.setPx(cx + Math.cos(t) * (rx - 1), cy + Math.sin(t) * (ry - 0.5), [255, 238, 196, Math.round(170 * alpha)]);
    }
    // 符文刻点
    const am = (a0 + a1) / 2;
    const mx = cx + Math.cos(am) * (rx - 3);
    const my = cy + Math.sin(am) * (ry - 1.4);
    p.rect(mx - 0.5, my - 0.5, 2, 2, [255, 252, 240, Math.round(210 * alpha)]);
  }
}

export function buildSetRingSheet() {
  const sheet = new Pix(64 * 6, 64);
  const frames = [];
  const rxList = [14, 19, 24, 27.5, 29.5, 31];
  const alphaList = [0.9, 1, 1, 0.72, 0.4, 0.2];
  for (let f = 0; f < 6; f++) {
    const p = new Pix(64, 64);
    const rx = rxList[f], alpha = alphaList[f];
    // 中性白/浅金绘制，便于 setTint 染成各套装色
    runeEllipseRing(p, 32, 34, rx, alpha, 12, f * 0.12);
    p.ringEllipse(32, 34, rx * 0.72, rx * 0.3, 1, [255, 246, 220, Math.round(170 * alpha)]);
    // 四方菱形符文
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
      const x = 32 + dx * (rx + 3), y = 34 + dy * (rx * 0.42 + 1.5);
      if (f <= 2) p.poly([[x, y - 2], [x + 1.8, y], [x, y + 2], [x - 1.8, y]], [255, 252, 236, Math.round(230 * alpha)]);
    });
    // 上升光粒
    const moteCount = f < 4 ? 10 - f * 2 : 2;
    for (let i = 0; i < moteCount; i++) {
      const h = hash01(i, f, 123);
      const x = 32 + (hash01(i, 9, 123) - 0.5) * (rx * 1.4);
      const y = 32 - (f * 3.5 + h * 12);
      const a = Math.max(0, (1 - f * 0.14) * (0.6 + h * 0.4));
      p.fillEllipse(x, y, 1.1, 1.1, [255, 250, 228, Math.round(220 * a)]);
    }
    frames.push(p);
    p.blitTo(sheet, f * 64, 0);
  }
  return { sheet, frames };
}

export function buildFxStaticFrames() {
  const frames = {};
  for (const kind of ['blue', 'purple', 'orange']) {
    frames[`fx/pillar_${kind}`] = buildPillar(kind);
    frames[`fx/ring_${kind}`] = buildGroundRing(kind);
  }
  frames['fx/star_particle'] = buildStarParticle();
  frames['fx/spark_particle'] = buildSparkParticle();
  frames['fx/set_ring_aura'] = buildStaticAuraRing();
  return frames;
}

function tintCanvas(src, hexStr) {
  const t = hex(hexStr);
  const out = new Pix(src.w, src.h);
  for (let i = 0; i < src.data.length; i += 4) {
    if (src.data[i + 3] === 0) continue;
    out.data[i] = Math.round((src.data[i] * t[0]) / 255);
    out.data[i + 1] = Math.round((src.data[i + 1] * t[1]) / 255);
    out.data[i + 2] = Math.round((src.data[i + 2] * t[2]) / 255);
    out.data[i + 3] = src.data[i + 3];
  }
  return out;
}

export function buildFxPreview(staticFrames, burstFrames, setRingFrames, equipFrames) {
  const W = 1240, H = 1140;
  const p = new Pix(W, H);
  // 模拟森林地面暗色背景（测试 ADD 叠加效果）
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const n = hash01(x, y, 42);
      const base = (x % 32 < 2 || y % 32 < 2) ? hex('#1B2B20') : mix(hex('#223828'), hex('#1A2B20'), n);
      p.setPx(x, y, base);
    }
  }
  p.text('P1 FX PREVIEW (SIMULATED ADDITIVE BLEND ON DARK FOREST)', 24, 18, hex('#F3D27A'), 2);

  // 1. 地面光柱 + 光环 + 真实装备图标组合
  p.text('GROUND DROP: PILLAR + RING + ITEM ICON (BLUE / PURPLE / ORANGE)', 24, 52, hex('#C8D4E8'), 1);
  const demos = [
    ['blue', 'wpn_bronze_valor_sword'],
    ['purple', 'wpn_steel_guard_greatsword'],
    ['orange', 'wpn_dragon_wrath_sword'],
  ];
  demos.forEach(([kind, id], i) => {
    const x = 60 + i * 340, y = 86;
    p.rect(x - 20, y - 10, 260, 304, hex('#1B2C21'));
    staticFrames[`fx/pillar_${kind}`].blitScaledAdd(p, x, y + 10, 3);
    staticFrames[`fx/ring_${kind}`].blitScaledAdd(p, x + 16, y + 168, 3);
    const icon = equipFrames[id];
    icon.blitScaled(p, x + 16, y + 116, 3);
    p.text(`FX/PILLAR_${kind.toUpperCase()}`, x - 12, y + 280, hex('#E6ECF8'), 1);
  });

  // 右侧展示静态常驻光环
  staticFrames['fx/set_ring_aura'].blitScaledAdd(p, 1080, 140, 2);
  p.text('FX/SET_RING_AURA', 1070, 290, hex('#C8D4E8'), 1);
  staticFrames['fx/star_particle'].blitScaled(p, 1080, 320, 4);
  staticFrames['fx/spark_particle'].blitScaled(p, 1130, 320, 4);
  p.text('PARTICLES', 1070, 360, hex('#C8D4E8'), 1);

  // 2. fx_burst_gold 6 帧分解
  const by = 418;
  p.text('FX_BURST_GOLD (6 FRAMES 64X64 15FPS, KEY FX_BURST_GOLD)', 24, by, hex('#F3D27A'), 2);
  burstFrames.forEach((f, i) => {
    const x = 24 + i * 200, y = by + 26;
    p.rect(x - 4, y - 4, 136, 136, hex('#1B2C21'));
    f.blitScaledAdd(p, x, y, 2);
    p.text(`FRAME ${i}`, x + 30, y + 140, hex('#B8C4DC'), 1);
  });

  // 3. fx_set_ring 6 帧分解 + 四件套染色展示
  const ry = 658;
  p.text('FX_SET_RING (6 FRAMES 64X64 15FPS, WHITE BASE FOR SET_TINT)', 24, ry, hex('#F3D27A'), 2);
  setRingFrames.forEach((f, i) => {
    const x = 24 + i * 200, y = ry + 26;
    p.rect(x - 4, y - 4, 136, 136, hex('#1B2C21'));
    f.blitScaledAdd(p, x, y, 2);
    p.text(`FRAME ${i}`, x + 30, y + 140, hex('#B8C4DC'), 1);
  });

  p.text('TINTED BY SET COLOR (FRAME 2)', 24, ry + 195, hex('#C8D4E8'), 1);
  const setTints = [
    ['bronze_valor', '#7CD9B8'],
    ['steel_guard', '#C28CFF'],
    ['dragon_wrath', '#FF9A3C'],
    ['immortal_sovereign', '#FFE29A'],
  ];
  setTints.forEach(([id, col], i) => {
    const x = 24 + i * 200, y = ry + 218;
    tintCanvas(setRingFrames[2], col).blitScaledAdd(p, x, y, 2);
    p.text(id, x + 10, y + 136, hex('#E6ECF8'), 1);
  });

  return { name: 'equipment-p1-fx-preview.png', canvas: p };
}
