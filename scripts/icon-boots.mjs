/**
 * P0 靴子图标（6 双，32×32，侧面轮廓朝右，原创）。
 */
import { Pix, OL, hex } from './pixel-pix.mjs';

export function buildBootIcons() {
  const out = {};

  // 1. 草鞋：草编厚底 + 交叉草绳面 + 露脚背凉鞋形
  out.bts_straw_shoes = new Pix(32, 32);
  {
    const p = out.bts_straw_shoes;
    // 后脚跟环与鞋面绳
    p.poly([[7, 23], [7, 15], [11, 14], [15, 19], [21, 20], [27, 22], [27, 25], [6, 25]], hex('#C9AE6B'));
    p.fillEllipse(16, 21.5, 6.5, 2.2, hex('#6B5030'));
    p.line(9, 15, 17, 23, hex('#E5CF8B'), 2);
    p.line(15, 16, 9, 23, hex('#B5964F'), 2);
    p.line(17, 19, 22, 23, hex('#B5964F'), 2);
    // 厚草编鞋底
    p.rect(5, 23, 23, 4, hex('#C2A258'));
    p.rect(5, 23, 23, 1, hex('#E6CF8B'));
    for (let x = 7; x < 27; x += 3) p.line(x, 24, x + 1, 26, hex('#8E6E32'), 1);
    p.outline(OL);
  }

  // 2. 铁靴：铁筒翻边 + 双铁箍 + 钢头圆鞋尖
  out.bts_iron_boots = new Pix(32, 32);
  {
    const p = out.bts_iron_boots;
    p.poly([[9, 5], [21, 5], [21, 19], [26, 21], [27, 26], [8, 26]], hex('#AEBBCE'), hex('#6E7C92'));
    p.poly([[9, 5], [13, 5], [13, 20], [11, 25], [9, 25]], hex('#D6E0EE'));
    p.rect(8, 4, 14, 3, hex('#DCE6F2'));
    p.rect(9, 10, 12, 2, hex('#68768C'));
    p.rect(9, 15, 12, 2, hex('#68768C'));
    p.fillEllipse(23, 23, 4.5, 3.2, hex('#C8D4E4'));
    p.rect(7, 25, 21, 3, hex('#4B5668'));
    p.outline(OL);
  }

  // 3. 勇者青铜靴：外撇铜筒口 + 铜绿竖纹 + 蓝皮带扣
  out.bts_bronze_valor_boots = new Pix(32, 32);
  {
    const p = out.bts_bronze_valor_boots;
    p.poly([[8, 5], [22, 5], [20, 9], [21, 19], [27, 22], [27, 26], [7, 26]], hex('#D9A552'), hex('#8E5C28'));
    p.poly([[9, 7], [13, 8], [13, 21], [9, 24]], hex('#F0C878'));
    p.line(17, 9, 17, 19, hex('#4FB699'), 1);
    p.line(11, 10, 11, 18, hex('#4FB699'), 1);
    p.rect(8, 10, 13, 2, hex('#2F6FAE'));
    p.rect(8, 16, 13, 2, hex('#2F6FAE'));
    p.rect(12, 10, 3, 2, hex('#9EE0FF'));
    p.rect(12, 16, 3, 2, hex('#9EE0FF'));
    p.poly([[18, 22], [26, 22], [26, 25], [18, 25]], hex('#B67F3A'));
    p.rect(6, 25, 22, 3, hex('#5E3E20'));
    p.rect(6, 25, 22, 1, hex('#4FB699'));
    p.outline(OL);
  }

  // 4. 精钢战靴：锋利尖翘鞋尖 + 折角胫甲棱 + 踝部紫晶
  out.bts_steel_guard_boots = new Pix(32, 32);
  {
    const p = out.bts_steel_guard_boots;
    p.poly([[9, 4], [21, 4], [20, 17], [25, 20], [30, 23], [27, 26], [8, 26]], hex('#BAC9DF'), hex('#6B7B98'));
    p.poly([[11, 6], [16, 5], [15, 20], [11, 24]], hex('#E8F1FC'));
    p.poly([[16, 6], [20, 6], [19, 18], [16, 20]], hex('#7A8BA8'));
    p.poly([[8, 16], [13, 18], [20, 16], [20, 18], [13, 20], [8, 18]], hex('#4F5B74'));
    p.poly([[10, 24], [26, 24], [30, 23], [27, 26], [8, 26]], hex('#313B52'));
    p.outline(OL);
    p.gem(16, 13, 2.4, 2.8, '#B46CFF', true);
  }

  // 5. 龙胫靴：三片赤金鳞甲 + 后掠火鳍 + 金包黑铁尖鞋
  out.bts_dragon_wrath_boots = new Pix(32, 32);
  {
    const p = out.bts_dragon_wrath_boots;
    // 后侧火鳍
    p.poly([[10, 16], [3, 7], [5, 14], [3, 15], [9, 21]], hex('#E05822'), hex('#8E2E18'));
    p.poly([[10, 4], [21, 4], [21, 18], [28, 22], [28, 26], [8, 26]], hex('#2C2332'), hex('#18121D'));
    // 三片叠鳞
    [[5, 5, 11], [10, 5, 11], [15, 4, 11]].forEach(([y, w, x]) => {
      p.poly([[x, y], [x + w, y], [x + w, y + 4], [x + w / 2, y + 6], [x, y + 4]], hex('#C84B22'));
      p.line(x + 1, y, x + w - 1, y, hex('#FFB84D'), 1);
    });
    p.poly([[20, 20], [28, 22], [28, 25], [20, 25]], hex('#E58E2C'));
    p.rect(7, 25, 22, 3, hex('#4A2218'));
    p.rect(7, 25, 22, 1, hex('#FF9A32'));
    p.outline(OL);
  }

  // 6. 不灭天靴：修长金尖圣靴 + 中轴金白圣脊 + 跟部小翼
  out.bts_immortal_sovereign_boots = new Pix(32, 32);
  {
    const p = out.bts_immortal_sovereign_boots;
    p.poly([[10, 4], [20, 4], [21, 16], [27, 20], [29, 24], [26, 26], [9, 26]], hex('#282233'), hex('#17121F'));
    // 金色中脊
    p.poly([[14, 5], [17, 5], [18, 19], [15, 22], [14, 19]], hex('#E2B852'));
    p.line(15, 6, 16, 18, hex('#FFF0B8'), 1);
    p.rect(9, 4, 12, 2, hex('#D8AA48'));
    // 跟部金翼
    p.poly([[9, 17], [4, 13], [5, 18], [3, 19], [8, 22]], hex('#D8AA48'));
    // 金包鞋尖
    p.poly([[22, 20], [28, 22], [28, 25], [21, 25]], hex('#E6BE5C'));
    p.rect(8, 25, 20, 2, hex('#B88C34'));
    p.outline(OL);
    p.gem(16, 10, 1.8, 1.8, '#FFF6DC', true);
  }

  return out;
}
