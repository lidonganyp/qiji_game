/**
 * P0 护腿图标（5 件，32×32，正面腿甲轮廓，原创）。
 */
import { Pix, OL, hex } from './pixel-pix.mjs';

export function buildLeggingIcons() {
  const out = {};

  // 1. 皮护腿：棕皮筒 + 圆护膝皮片 + 双皮带铜扣
  out.leg_leather_leggings = new Pix(32, 32);
  {
    const p = out.leg_leather_leggings;
    p.poly([[10, 4], [22, 4], [23, 14], [21, 29], [11, 29], [9, 14]], hex('#8E6242'), hex('#5E3E29'));
    p.rect(11, 5, 2, 23, hex('#A87852'));
    p.rect(9, 8, 14, 2, hex('#5A3A26'));
    p.rect(10, 22, 12, 2, hex('#5A3A26'));
    p.fillEllipse(16, 15.5, 6, 4.8, hex('#9E6E4A'));
    p.fillEllipse(15, 14.5, 3.5, 2.2, hex('#BC8A62'));
    p.outline(OL);
    p.rect(14, 8, 4, 2, hex('#C89B52'));
    p.rect(14, 22, 4, 2, hex('#C89B52'));
  }

  // 2. 铁护腿：钢板大腿 + 拱顶护膝帽 + 竖脊胫甲
  out.leg_iron_leggings = new Pix(32, 32);
  {
    const p = out.leg_iron_leggings;
    p.poly([[9, 4], [23, 4], [24, 13], [22, 29], [10, 29], [8, 13]], hex('#A8B5C8'), hex('#69788E'));
    p.rect(11, 5, 2, 23, hex('#DCE6F2'));
    p.fillEllipse(16, 14.5, 7, 5, hex('#BCC8DA'));
    p.fillEllipse(15, 13.5, 4, 2.5, hex('#EEF5FF'));
    p.rect(9, 19, 14, 2, hex('#59677D'));
    p.rect(10, 27, 12, 2, hex('#59677D'));
    p.outline(OL);
    p.gem(16, 14, 1.6, 1.6, '#46B86C', true);
    p.setPx(10, 14, hex('#DCE6F2'));
    p.setPx(22, 14, hex('#BCC8DA'));
  }

  // 3. 精钢护腿：外扩翼甲 + 棱角紫晶护膝 + 锐钢棱面
  out.leg_steel_guard_leggings = new Pix(32, 32);
  {
    const p = out.leg_steel_guard_leggings;
    // 两侧外扩翼甲
    p.poly([[10, 8], [4, 10], [5, 19], [10, 18]], hex('#9AAAC4'), hex('#56647E'));
    p.poly([[22, 8], [28, 10], [27, 19], [22, 18]], hex('#7C8CA8'), hex('#434E66'));
    p.poly([[9, 4], [23, 4], [23, 16], [21, 29], [11, 29], [9, 16]], hex('#B8C7DE'), hex('#6D7E9C'));
    p.poly([[16, 4], [23, 4], [23, 16], [21, 29], [16, 29]], hex('#8595B2'));
    p.line(16, 19, 16, 28, hex('#EAF2FF'), 1);
    p.outline(OL);
    // 棱角护膝
    p.poly([[16, 11], [22, 15], [16, 20], [10, 15]], hex('#D6E2F2'));
    p.outline(OL);
    p.gem(16, 15, 3.2, 3.2, '#B46CFF', true);
  }

  // 4. 龙筋护腿：黑铁底 + 龙翼金护膝 + 斜金筋纹与赤金胫条
  out.leg_dragon_wrath_leggings = new Pix(32, 32);
  {
    const p = out.leg_dragon_wrath_leggings;
    p.poly([[9, 4], [23, 4], [23, 14], [21, 29], [11, 29], [9, 14]], hex('#2B2233'), hex('#17121E'));
    // 斜向金筋纹
    p.line(10, 6, 21, 10, hex('#E0902E'), 2);
    p.line(10, 10, 20, 14, hex('#B86224'), 2);
    // 胫前赤金条
    p.poly([[13, 20], [19, 20], [18, 28], [14, 28]], hex('#C84B22'));
    p.line(15, 21, 15, 27, hex('#FFB84D'), 1);
    p.outline(OL);
    // 向两侧挑出的龙翼形护膝
    p.poly([[16, 12], [22, 14], [27, 9], [26, 15], [22, 19], [10, 19], [6, 15], [5, 9], [10, 14]], hex('#E8962E'), hex('#9E381C'));
    p.poly([[10, 14], [16, 13], [22, 14], [20, 17], [12, 17]], hex('#FFC857'));
    p.outline(OL);
    p.gem(16, 15.5, 2.2, 2.2, '#FF5E22', true);
  }

  // 5. 不灭胫甲：黑金圣龛竖框 + 金白圣晶条 + 日徽圆护膝
  out.leg_immortal_sovereign_leggings = new Pix(32, 32);
  {
    const p = out.leg_immortal_sovereign_leggings;
    p.poly([[9, 4], [23, 4], [23, 14], [21, 29], [11, 29], [9, 14]], hex('#272130'), hex('#16121E'));
    // 正面金框圣龛
    p.poly([[13, 18], [19, 18], [18, 28], [14, 28]], hex('#D8AA48'));
    p.poly([[14, 19], [18, 19], [17.5, 27], [14.5, 27]], hex('#3A2E18'));
    p.line(16, 19, 16, 27, hex('#FFF2C8'), 2);
    // 侧短金翼
    p.poly([[9, 20], [6, 18], [7, 22], [9, 23]], hex('#D8AA48'));
    p.poly([[23, 20], [26, 18], [25, 22], [23, 23]], hex('#D8AA48'));
    p.rect(9, 4, 14, 2, hex('#C89A3C'));
    p.outline(OL);
    // 日徽圆护膝
    p.ringEllipse(16, 14, 4.6, 4.6, 1.8, hex('#E6BE5C'));
    p.fillEllipse(16, 14, 2.2, 2.2, hex('#FFF8DC'));
  }

  return out;
}
