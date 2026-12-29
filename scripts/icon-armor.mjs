/**
 * P0 铠甲图标（6 件，32×32，原创剪影）。
 */
import { Pix, OL, hex, mix } from './pixel-pix.mjs';

export function buildArmorIcons() {
  const out = {};

  // 1. 布衣：软布交领 + 宽短袖 + 布腰带与补丁
  out.arm_cloth_robe = new Pix(32, 32);
  {
    const p = out.arm_cloth_robe;
    p.poly([[10, 5], [22, 5], [27, 8], [30, 14], [25, 17], [24, 28], [8, 28], [7, 17], [2, 14], [5, 8]], hex('#C4B8A0'), hex('#9C8E74'));
    p.poly([[10, 5], [16, 15], [12, 18], [6, 8]], hex('#D8CEBA'));
    p.poly([[22, 5], [16, 15], [20, 18], [26, 8]], hex('#B2A48A'));
    p.rect(8, 20, 16, 3, hex('#6E5038'));
    p.rect(15, 20, 3, 3, hex('#8E6A4B'));
    p.line(17, 23, 19, 27, hex('#6E5038'), 2);
    p.line(11, 13, 10, 18, hex('#8F8168'), 1);
    p.line(21, 14, 22, 18, hex('#8F8168'), 1);
    p.rect(18, 24, 4, 3, hex('#A6977C'));
    p.outline(OL);
  }

  // 2. 锁子甲：连环锁网纹 + 绿衬领 + 铁扣皮带
  out.arm_chainmail = new Pix(32, 32);
  {
    const p = out.arm_chainmail;
    p.poly([[10, 5], [22, 5], [27, 8], [29, 13], [25, 15], [25, 27], [7, 27], [7, 15], [3, 13], [5, 8]], hex('#AEBBCC'), hex('#7C8A9E'));
    // 锁甲环纹（交错深点）
    for (let y = 10; y < 26; y++) {
      for (let x = 8; x < 24; x++) {
        if ((x + y) % 3 === 0 && p.data[(y * 32 + x) * 4 + 3] > 0) p.setPx(x, y, hex('#667386'));
        else if ((x - y + 32) % 3 === 0 && p.data[(y * 32 + x) * 4 + 3] > 0) p.setPx(x, y, hex('#DCE6F2'));
      }
    }
    p.poly([[11, 5], [16, 12], [21, 5], [19, 5], [16, 9], [13, 5]], hex('#3DB768'));
    p.rect(7, 21, 18, 3, hex('#5A4030'));
    p.rect(14, 20, 4, 5, hex('#DCE6F2'));
    p.rect(15, 21, 2, 3, hex('#5A4030'));
    p.outline(OL);
  }

  // 3. 勇者青铜铠：圆阔铜肩 + 圆形勇盾胸徽 + 铜绿镶线 + 蓝腰带
  out.arm_bronze_valor_armor = new Pix(32, 32);
  {
    const p = out.arm_bronze_valor_armor;
    const bronze = hex('#D9A552'), bronzeD = hex('#8E5C28'), patina = hex('#4FB699');
    p.poly([[11, 6], [21, 6], [26, 11], [24, 23], [25, 28], [7, 28], [8, 23], [6, 11]], bronze, bronzeD);
    p.fillEllipse(6, 11, 5.5, 5.5, hex('#E2B262'));
    p.fillEllipse(26, 11, 5.5, 5.5, hex('#C99244'));
    p.ringEllipse(6, 11, 5.5, 5.5, 1.2, patina);
    p.ringEllipse(26, 11, 5.5, 5.5, 1.2, patina);
    p.poly([[10, 8], [22, 8], [23, 19], [16, 22], [9, 19]], hex('#E6B968'));
    p.poly([[16, 8], [22, 8], [23, 19], [16, 22]], hex('#B9843C'));
    p.outline(OL);
    p.fillEllipse(16, 14, 5, 5, hex('#8E5C28'));
    p.ringEllipse(16, 14, 4.6, 4.6, 1.3, hex('#F5D58C'));
    p.fillEllipse(16, 14, 2.6, 2.6, hex('#3D9BEE'));
    p.setPx(15, 13, hex('#BCE8FF'));
    p.rect(8, 22, 16, 2, patina);
    p.rect(8, 24, 16, 2, hex('#2E6FB0'));
    p.outline(OL);
  }

  // 4. 精钢战甲：尖耸双层折角肩 + 冷钢人字棱线 + 紫晶核 + 紫衬战袍
  out.arm_steel_guard_armor = new Pix(32, 32);
  {
    const p = out.arm_steel_guard_armor;
    p.poly([[11, 6], [21, 6], [25, 11], [23, 22], [26, 29], [6, 29], [9, 22], [7, 11]], hex('#5E6D8A'), hex('#343D54'));
    p.poly([[13, 23], [19, 23], [21, 29], [11, 29]], hex('#5B3488'));
    // 尖角肩甲
    p.poly([[11, 7], [6, 3], [1, 6], [3, 12], [10, 12]], hex('#DCE7F5'), hex('#7D8CA8'));
    p.poly([[21, 7], [26, 3], [31, 6], [29, 12], [22, 12]], hex('#BCCBE0'), hex('#5A6884'));
    p.poly([[12, 10], [8, 9], [4, 12], [9, 14]], hex('#9FAEC7'));
    p.poly([[20, 10], [24, 9], [28, 12], [23, 14]], hex('#7C8CA8'));
    // 胸板
    p.poly([[11, 7], [16, 6], [21, 7], [23, 15], [16, 23], [9, 15]], hex('#B4C2D8'), hex('#6B7A96'));
    p.poly([[16, 6], [21, 7], [23, 15], [16, 23]], hex('#7E8EA8'));
    p.poly([[10, 14], [16, 19], [22, 14], [16, 21]], hex('#DCE7F5'));
    p.outline(OL);
    p.gem(16, 13, 3.2, 3.8, '#B46CFF', true);
    p.rect(10, 22, 12, 2, hex('#3B2B5C'));
    p.rect(14, 22, 4, 2, hex('#D7B468'));
    p.outline(OL);
  }

  // 5. 龙鳞甲：曜黑底 + 三排赤金鳞甲 + 三焰肩 + 熔火裂核
  out.arm_dragon_wrath_armor = new Pix(32, 32);
  {
    const p = out.arm_dragon_wrath_armor;
    p.poly([[10, 6], [22, 6], [26, 11], [24, 24], [25, 28], [7, 28], [8, 24], [6, 11]], hex('#2B2233'), hex('#17121E'));
    // 三焰肩甲（火焰尖顶）
    p.poly([[10, 9], [7, 2], [5, 6], [2, 4], [2, 11], [6, 15], [11, 13]], hex('#8E3B1C'), hex('#3B1B1E'));
    p.poly([[22, 9], [25, 2], [27, 6], [30, 4], [30, 11], [26, 15], [21, 13]], hex('#7A3118'), hex('#2E151B'));
    p.poly([[7, 4], [5, 9], [8, 12], [4, 8], [2, 10], [3, 5]], hex('#FF9E36'));
    p.poly([[25, 4], [27, 9], [24, 12], [28, 8], [30, 10], [29, 5]], hex('#F58A2A'));
    // 鳞片行（逐片描边，避免横向粘成条纹）
    const rows = [[11, 4], [14.5, 5], [18, 5]];
    rows.forEach(([ry, count], ri) => {
      const startX = 16 - ((count - 1) * 4.4) / 2;
      for (let i = 0; i < count; i++) {
        const sx = startX + i * 4.4;
        const t = new Pix(32, 32);
        t.poly([[sx - 2, ry], [sx + 2, ry], [sx + 2, ry + 2.4], [sx, ry + 4], [sx - 2, ry + 2.4]], ri % 2 ? hex('#B54524') : hex('#D55B2A'));
        t.outline(hex('#1C1218'), false);
        t.blitTo(p, 0, 0);
        p.line(sx - 1.5, ry + 0.5, sx + 1.5, ry + 0.5, hex('#FFC55C'), 1);
      }
    });
    p.outline(OL);
    // 胸口熔核
    p.gem(16, 15, 2.8, 3.2, '#FF6A22', true);
    p.star4(16, 15, 2.2, hex('#FFF0B0'));
    p.rect(9, 25, 14, 2, hex('#D98E2B'));
    p.outline(OL);
  }

  // 6. 不灭圣铠：黑金圣殿双拱 + 日蚀圣徽 + 尖顶圣肩
  out.arm_immortal_sovereign_armor = new Pix(32, 32);
  {
    const p = out.arm_immortal_sovereign_armor;
    const gold = hex('#E2B852'), goldL = hex('#FAE39A'), dark = hex('#231F2D'), darkL = hex('#3A3348');
    p.poly([[10, 6], [22, 6], [26, 11], [24, 22], [26, 29], [6, 29], [8, 22], [6, 11]], dark, darkL);
    p.poly([[13, 23], [19, 23], [20, 29], [12, 29]], hex('#171420'));
    // 尖拱肩甲
    p.poly([[10, 8], [5, 2], [1, 8], [2, 13], [10, 13]], gold, hex('#9C722B'));
    p.poly([[22, 8], [27, 2], [31, 8], [30, 13], [22, 13]], hex('#C89A3C'), hex('#7C5820'));
    p.poly([[5, 5], [3, 9], [8, 11]], goldL);
    p.poly([[27, 5], [29, 9], [24, 11]], gold);
    // 金色双拱肋线
    p.poly([[10, 8], [13, 7], [15, 20], [13, 21]], gold);
    p.poly([[22, 8], [19, 7], [17, 20], [19, 21]], hex('#C89A3C'));
    p.line(16, 22, 16, 28, gold, 1);
    p.outline(OL);
    // 日蚀圣徽
    p.ringEllipse(16, 14, 4.5, 4.5, 1.8, goldL);
    p.fillEllipse(16, 14, 2.3, 2.3, hex('#FFFDF0'));
    p.star4(16, 14, 3.2, hex('#FFE89E'));
    p.gem(16, 14, 1.4, 1.4, '#FFFDF2', true);
    p.outline(OL);
  }

  void mix;
  return out;
}
