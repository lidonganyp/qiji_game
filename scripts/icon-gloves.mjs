/**
 * P0 手套图标（5 只，32×32，原创剪影）。
 */
import { Pix, OL, hex } from './pixel-pix.mjs';

export function buildGloveIcons() {
  const out = {};

  // 1. 粗布手套：软布连指/四指块 + 布腕带 + 手背补丁
  out.glv_coarse_gloves = new Pix(32, 32);
  {
    const p = out.glv_coarse_gloves;
    p.poly([[8, 28], [8, 16], [7, 13], [9, 10], [11, 11], [12, 8], [15, 8], [16, 7], [19, 8], [20, 9], [23, 10], [24, 14], [24, 28]], hex('#BCA98D'), hex('#938066'));
    p.poly([[8, 18], [4, 15], [3, 18], [7, 23], [9, 22]], hex('#A69378'));
    p.rect(7, 25, 17, 4, hex('#6E5944'));
    p.rect(8, 25, 15, 1, hex('#8E775C'));
    p.line(12, 11, 12, 15, hex('#8E7B62'), 1);
    p.line(16, 9, 16, 14, hex('#8E7B62'), 1);
    p.line(20, 11, 20, 15, hex('#8E7B62'), 1);
    p.rect(13, 17, 6, 4, hex('#CDBB9E'));
    p.outline(OL);
    p.rect(13, 26, 3, 2, hex('#C69B52'));
  }

  // 2. 铁手套：分节铁指板 + 手背铁棱 + 宽铁腕甲 + 绿铆钉
  out.glv_iron_gloves = new Pix(32, 32);
  {
    const p = out.glv_iron_gloves;
    p.poly([[8, 28], [8, 14], [10, 8], [13, 7], [14, 6], [18, 6], [19, 7], [22, 7], [24, 10], [24, 28]], hex('#B0BDCE'), hex('#738298'));
    // 拇指钢甲
    p.poly([[8, 18], [4, 14], [2, 16], [6, 23], [8, 23]], hex('#9AA8BC'));
    // 指节分片缝
    [13, 17, 21].forEach(x => p.line(x, 8, x, 15, hex('#4F5C70'), 1));
    p.line(9, 14, 23, 14, hex('#5C6A80'), 1);
    p.rect(8, 16, 16, 2, hex('#E2ECF8'));
    p.rect(7, 24, 18, 4, hex('#8493A8'));
    p.rect(7, 24, 18, 1, hex('#DCE6F2'));
    p.outline(OL);
    p.gem(15, 19.5, 1.8, 1.8, '#46C878', true);
  }

  // 3. 精钢护手：外张尖翼腕甲 + 人字钢棱 + 紫晶手背甲
  out.glv_steel_guard_gauntlets = new Pix(32, 32);
  {
    const p = out.glv_steel_guard_gauntlets;
    // 外张尖翼护腕
    p.poly([[11, 22], [2, 19], [1, 23], [6, 29], [11, 29]], hex('#9BAAC4'), hex('#55627C'));
    p.poly([[21, 22], [30, 19], [31, 23], [26, 29], [21, 29]], hex('#7A8AA6'), hex('#434E66'));
    p.poly([[9, 27], [9, 14], [11, 7], [15, 6], [16, 5], [20, 6], [23, 8], [23, 27]], hex('#C6D4E8'), hex('#7888A4'));
    p.poly([[16, 6], [20, 6], [23, 8], [23, 27], [16, 27]], hex('#8B9BB8'));
    p.poly([[10, 15], [16, 19], [22, 15], [16, 21]], hex('#EAF2FF'));
    p.poly([[10, 18], [16, 22], [22, 18], [16, 24]], hex('#5B6A85'));
    p.line(13, 8, 13, 13, hex('#536079'), 1);
    p.line(19, 8, 19, 13, hex('#536079'), 1);
    p.outline(OL);
    p.gem(16, 14, 2.8, 3.2, '#B46CFF', true);
  }

  // 4. 龙爪手套：黑鳞护腕 + 三根赤金利爪 + 熔核手背
  out.glv_dragon_wrath_gloves = new Pix(32, 32);
  {
    const p = out.glv_dragon_wrath_gloves;
    // 三根金爪（从手背指端向外伸出的尖锐利爪）
    p.poly([[10, 11], [4, 3], [5, 10], [9, 15]], hex('#FFCF68'), hex('#B84A1E'));
    p.poly([[14, 9], [11, 1], [13, 8], [13, 14]], hex('#FFD978'), hex('#C85624'));
    p.poly([[18, 9], [20, 1], [20, 9], [18, 14]], hex('#FFC85C'), hex('#A8401B'));
    p.poly([[22, 11], [27, 4], [25, 12], [22, 15]], hex('#F0AC44'), hex('#8E3418'));
    // 黑鳞手掌与护腕
    p.poly([[9, 28], [9, 14], [22, 14], [22, 28]], hex('#2D2331'), hex('#17121C'));
    for (let y = 23; y < 28; y += 2) {
      for (let x = 10; x < 21; x += 3) p.line(x, y, x + 1.5, y + 1.5, hex('#8E3E22'), 1);
    }
    p.poly([[12, 15], [16, 13], [20, 15], [16, 22]], hex('#D94E22'));
    p.outline(OL);
    p.gem(16, 18, 2.4, 2.4, '#FF7A26', true);
    p.outline(OL);
  }

  // 5. 不灭战手套：黑金礼服式战甲 + 手背日冕圆徽 + 白衬尖拱护腕
  out.glv_immortal_sovereign_gloves = new Pix(32, 32);
  {
    const p = out.glv_immortal_sovereign_gloves;
    // 白金尖拱护腕底衬
    p.poly([[10, 21], [3, 15], [5, 24], [8, 29], [24, 29], [27, 24], [29, 15], [22, 21]], hex('#F2E6C8'), hex('#C4AD7A'));
    // 黑金手背与手指
    p.poly([[10, 28], [10, 13], [12, 8], [16, 7], [20, 8], [22, 13], [22, 28]], hex('#2A2435'), hex('#181420'));
    p.rect(10, 12, 12, 2, hex('#D8AA48'));
    p.rect(10, 20, 12, 2, hex('#C99B3E'));
    p.line(14, 8, 14, 12, hex('#E6BE5C'), 1);
    p.line(18, 8, 18, 12, hex('#E6BE5C'), 1);
    p.outline(OL);
    p.ringEllipse(16, 16, 3.4, 3.4, 1.3, hex('#F2CE6E'));
    p.fillEllipse(16, 16, 1.5, 1.5, hex('#FFF8DC'));
    p.star4(16, 16, 2.2, hex('#FFE8A0'));
  }

  return out;
}
