/**
 * P0 武器图标（6 把，32×32，原创剪影）。
 */
import { Pix, OL, hex, rgba, mix, shade, part } from './pixel-pix.mjs';

function rotateInto(dst, src, sxPivot, syPivot, dxPivot, dyPivot, deg) {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  for (let y = 0; y < dst.h; y++) {
    for (let x = 0; x < dst.w; x++) {
      const dx = x - dxPivot;
      const dy = y - dyPivot;
      const sx = Math.round(sxPivot + dx * cos + dy * sin);
      const sy = Math.round(syPivot - dx * sin + dy * cos);
      if (sx < 0 || sy < 0 || sx >= src.w || sy >= src.h) continue;
      const i = (sy * src.w + sx) * 4;
      if (src.data[i + 3] === 0) continue;
      dst.setPx(x, y, [src.data[i], src.data[i + 1], src.data[i + 2], src.data[i + 3]]);
    }
  }
}

function bladePart(halfW, topY, botY, cLeft, cRight, tipY, fullerColor = null) {
  void topY;
  return part(32, 48, p => {
    const cx = 16;
    const full = [
      [cx, tipY], [cx + halfW * 0.72, tipY + 5], [cx + halfW, botY - 3],
      [cx + halfW * 0.85, botY], [cx - halfW * 0.85, botY], [cx - halfW, botY - 3],
      [cx - halfW * 0.72, tipY + 5],
    ];
    p.poly(full, cLeft, cRight);
    p.poly([[cx, tipY], [cx + halfW * 0.72, tipY + 5], [cx + halfW, botY - 3], [cx + halfW * 0.85, botY], [cx, botY]], cRight);
    p.line(cx, tipY + 1, cx, botY - 1, mix(cLeft, [255, 255, 255], 0.25), 1);
    if (fullerColor) p.line(cx - 1, tipY + 8, cx - 1, botY - 3, fullerColor, 1);
  });
}

export function buildWeaponIcons() {
  const out = {};

  // 1. 铁剑：短阔铁刃 + 直铁十字护手 + 木柄铁首
  {
    const s = part(32, 48, p => {
      const blade = bladePart(3.6, 12, 29, hex('#B8C0CC'), hex('#7A8494'), 7);
      blade.blitTo(p, 0, 0);
      p.rect(15, 13, 1, 14, hex('#D6DCE6'));
      p.rect(10, 28, 12, 3, hex('#6E5B48'));
      p.rect(10, 28, 12, 1, hex('#9B8670'));
      p.rect(10, 27, 2, 5, hex('#5B4B3B'));
      p.rect(20, 27, 2, 5, hex('#5B4B3B'));
      p.rect(14, 31, 4, 9, hex('#5E4230'));
      for (let y = 32; y < 40; y += 2) p.rect(14, y, 4, 1, hex('#856348'));
      p.fillEllipse(16, 41, 3, 3, hex('#8A93A0'));
      p.rect(15, 40, 2, 1, hex('#C8D0DC'));
      p.outline(OL);
    });
    const c = new Pix(32, 32);
    rotateInto(c, s, 16, 30, 15, 19, -40);
    out.wpn_iron_sword = c;
  }

  // 2. 精钢长剑：修长镜面刃 + 上扬钢翼护手 + 绿珐琅/翡翠剑首
  {
    const s = part(32, 48, p => {
      const blade = bladePart(3.6, 8, 28, hex('#F2F8FF'), hex('#9AAEC8'), 3, hex('#B5CBE3'));
      blade.blitTo(p, 0, 0);
      p.poly([[9, 27], [5, 24], [6, 29], [12, 31], [20, 31], [26, 29], [27, 24], [23, 27]], hex('#A8B8CE'), hex('#64748E'));
      p.poly([[6, 25], [6, 28], [12, 29], [20, 29], [26, 28], [26, 25], [23, 27], [9, 27]], hex('#D5E2F2'));
      p.outline(OL);
      p.gem(16, 29, 2.4, 2.4, '#3CC873', true);
      p.rect(14, 32, 4, 9, hex('#285E3D'));
      for (let y = 33; y < 41; y += 2) p.rect(14, y, 4, 1, hex('#5BCB7E'));
      p.gem(16, 42.5, 2.8, 2.8, '#44D486', true);
      p.outline(OL);
    });
    const c = new Pix(32, 32);
    rotateInto(c, s, 16, 30, 15, 18, -42);
    out.wpn_fine_steel_sword = c;
  }

  // 3. 勇者青铜剑：阔叶铜刃 + 蓝色能量槽 + 弧月铜盾护手 + 铜绿纹
  {
    const bronzeL = hex('#F0C878');
    const bronzeR = hex('#B67F3A');
    const bronzeD = hex('#7E5126');
    const patina = hex('#4FB699');
    const s = part(32, 48, p => {
      p.poly([[16, 7], [20, 13], [21.5, 18], [19, 30], [13, 30], [10.5, 18], [12, 13]], bronzeL, bronzeR);
      p.poly([[16, 8], [20, 13], [21.5, 18], [19, 30], [16, 30]], bronzeR);
      p.line(16, 12, 16, 28, hex('#4DC3FF'), 2);
      p.line(15, 13, 15, 27, hex('#A8ECFF'), 1);
      p.poly([[11, 20], [15, 22], [21, 19]], patina);
      p.outline(OL);
      // 弧月护手
      p.poly([[5, 25], [10, 26], [13, 28], [19, 28], [22, 26], [27, 25], [24, 31], [20, 33], [12, 33], [8, 31]], hex('#D8A552'), bronzeD);
      p.poly([[6, 26], [11, 28], [21, 28], [26, 26], [23, 29], [9, 29]], bronzeL);
      p.setPx(8, 28, patina);
      p.setPx(24, 28, patina);
      p.setPx(9, 29, patina);
      p.setPx(23, 29, patina);
      p.rect(14, 33, 4, 8, hex('#234E78'));
      for (let y = 34; y < 41; y += 2) p.rect(14, y, 4, 1, hex('#5DAEFF'));
      p.gem(16, 42.5, 3.2, 3.2, '#46B8FF', false);
      p.outline(OL);
    });
    const c = new Pix(32, 32);
    rotateInto(c, s, 16, 31, 16, 17, -36);
    out.wpn_bronze_valor_sword = c;
  }

  // 4. 精钢巨剑：超宽重剑身 + 折角翼状大护手 + 紫晶核心
  {
    const steel = hex('#CBD7E8');
    const steelDark = hex('#72829C');
    const steelDeep = hex('#46526B');
    const s = part(32, 50, p => {
      p.poly([[16, 2], [21.5, 8], [21.5, 29], [10.5, 29], [10.5, 8]], steel, steelDark);
      p.poly([[16, 2], [21.5, 8], [21.5, 29], [16, 29]], steelDark);
      p.line(16, 4, 16, 27, hex('#F5FAFF'), 2);
      p.rect(13, 12, 1, 13, hex('#EEF5FF'));
      p.rect(19, 12, 1, 13, hex('#8E6BE8'));
      // 折角翼护手
      p.poly([[15, 28], [6, 21], [3, 23], [8, 31], [13, 32], [19, 32], [24, 31], [29, 23], [26, 21], [17, 28]], steelDeep, hex('#2E364B'));
      p.poly([[6, 22], [14, 29], [18, 29], [26, 22], [22, 30], [10, 30]], steel);
      p.outline(OL);
      p.gem(16, 30, 3.4, 3.4, '#B46CFF', true);
      p.rect(14, 34, 4, 9, hex('#29233F'));
      for (let y = 35; y < 43; y += 2) p.rect(14, y, 4, 1, hex('#6B52A8'));
      p.poly([[16, 40], [20, 44], [16, 48], [12, 44]], hex('#9A6BE0'));
      p.outline(OL);
      p.gem(16, 44, 1.8, 1.8, '#D49CFF', true);
      p.outline(OL);
    });
    const c = new Pix(32, 32);
    rotateInto(c, s, 16, 32, 16, 16, -42);
    out.wpn_steel_guard_greatsword = c;
  }

  // 5. 龙牙剑：宽阔黑铁焰刃 + 三齿龙牙背刺 + 熔金大刃口 + 展翼金焰护手
  {
    const s = part(32, 50, p => {
      // 宽阔弯刃：右侧平滑刀背弧线，左侧三枚外凸龙牙刃齿
      const blade = [
        [16, 3], [23, 10], [26, 19], [24, 29], [13, 29],
        [11, 24], [7, 23], [11, 18], [6, 16], [11, 12], [8, 8], [13, 8],
      ];
      p.poly(blade, hex('#3A2836'), hex('#221824'));
      // 大面积熔金-橙红火刃带（沿左侧刃齿铺展）
      p.poly([
        [13, 7], [9, 9], [12.5, 12.5], [7.5, 16], [12, 18.5], [8.5, 22.5], [13, 24.5], [14.5, 28], [19, 28],
        [16, 21], [15, 14],
      ], hex('#FF6A22'), hex('#FF9E32'));
      // 黑铁厚脊 + 亮金刃缘高光
      p.poly([[16, 4], [22, 10], [24, 19], [22.5, 28], [19, 28], [17, 18]], hex('#2B1E2D'), hex('#4A2C34'));
      p.line(13, 8, 11, 12, hex('#FFD25C'), 1);
      p.line(9, 16, 12, 18, hex('#FFD25C'), 1);
      p.line(10, 23, 14, 25, hex('#FFD25C'), 1);
      p.outline(OL);
      // 简洁有力的金焰翼护手（不抢剑身）
      p.poly([[9, 29], [4, 25], [5, 30], [10, 33], [22, 33], [27, 30], [28, 25], [23, 29]], hex('#D99632'), hex('#7E3A18'));
      p.line(7, 28, 13, 31, hex('#FFE08A'), 1);
      p.line(19, 31, 25, 28, hex('#FFE08A'), 1);
      p.outline(OL);
      p.gem(16, 31, 2.4, 2.4, '#FF6A26', false);
      p.rect(14, 34, 4, 9, hex('#2C1822'));
      for (let y = 35; y < 43; y += 2) p.rect(14, y, 4, 1, hex('#D95B2E'));
      p.gem(16, 44.5, 3.2, 3.2, '#FF7A2A', false);
    });
    const c = new Pix(32, 32);
    rotateInto(c, s, 16, 32, 16, 17, -36);
    out.wpn_dragon_wrath_sword = c;
  }

  // 6. 不灭天剑：象牙圣钢直刃 + 金黑分明日轮护手 + 黑金柄与白金星首
  {
    const s = part(32, 52, p => {
      p.poly([[16, 1], [21, 8], [21, 18], [22.5, 21], [20, 28], [12, 28], [9.5, 21], [11, 18], [11, 8]], hex('#FFFDF6'), hex('#D2C7B0'));
      p.poly([[16, 1], [21, 8], [21, 18], [22.5, 21], [20, 28], [16, 28]], hex('#BFB59E'));
      p.line(16, 2, 16, 27, hex('#D9A844'), 2);
      p.outline(OL);
      // 日轮护手（外圈金环 + 深色内环底衬，保证与浅色剑身层次分明）
      const cx = 16, cy = 30;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        p.line(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5, cx + Math.cos(a) * 8.5, cy + Math.sin(a) * 8.5, hex('#E8BD56'), 2);
      }
      p.fillEllipse(cx, cy, 6.5, 6.5, hex('#D6A648'));
      p.ringEllipse(cx, cy, 5.8, 5.8, 1.5, hex('#FFF0B8'));
      p.fillEllipse(cx, cy, 4, 4, hex('#241C18'));
      p.outline(OL);
      p.gem(16, 30, 2.6, 2.6, '#FFF4CC', true);
      // 黑曜金箍柄（与剑身强对比）
      p.rect(14, 36, 4, 11, hex('#231C2C'));
      for (let y = 37; y < 47; y += 3) p.rect(14, y, 4, 1, hex('#E2B852'));
      p.poly([[16, 45], [20, 49], [16, 53], [12, 49]], hex('#D6A648'));
      p.outline(OL);
      p.gem(16, 49, 1.8, 1.8, '#FFFBE8', true);
    });
    const c = new Pix(32, 32);
    rotateInto(c, s, 16, 33, 16, 15, -40);
    out.wpn_immortal_sovereign_sword = c;
  }

  return out;
}

export { mix, rgba };
