/**
 * P0 头盔图标（6 顶，32×32，原创剪影）。
 */
import { Pix, OL, hex } from './pixel-pix.mjs';

export function buildHelmetIcons() {
  const out = {};

  // 1. 皮帽：软皮圆帽 + 翻边缝线与护耳
  out.hlm_leather_cap = new Pix(32, 32);
  {
    const p = out.hlm_leather_cap;
    p.poly([[7, 18], [7, 12], [10, 6], [16, 4], [22, 6], [25, 12], [25, 18]], hex('#996B45'), hex('#6E482D'));
    p.poly([[10, 8], [14, 6], [13, 16], [9, 16]], hex('#B07E55'));
    p.rect(6, 17, 20, 4, hex('#68432A'));
    p.rect(6, 17, 20, 1, hex('#9C714C'));
    for (let x = 8; x < 25; x += 3) p.setPx(x, 19, hex('#D1AC7E'));
    p.poly([[22, 18], [26, 18], [26, 25], [22, 24]], hex('#7A5134'));
    p.rect(21, 22, 3, 2, hex('#C69B52'));
    p.outline(OL);
  }

  // 2. 铁盔：护鼻兜帽铁盔 + T 形面缝 + 墨绿盔带
  out.hlm_iron_helm = new Pix(32, 32);
  {
    const p = out.hlm_iron_helm;
    p.poly([[6, 25], [6, 12], [9, 5], [16, 3], [23, 5], [26, 12], [26, 25], [20, 25], [20, 18], [12, 18], [12, 25]], hex('#A6B2C4'), hex('#667387'));
    p.poly([[8, 9], [12, 5], [12, 23], [8, 23]], hex('#CED8E6'));
    p.poly([[14, 2], [19, 4], [15, 4], [10, 7]], hex('#3E7A54'));
    // 眼缝与护鼻
    p.rect(8, 13, 6, 3, hex('#1B1E28'));
    p.rect(18, 13, 6, 3, hex('#1B1E28'));
    p.rect(15, 11, 3, 12, hex('#D6E0EE'));
    p.rect(15, 11, 1, 12, hex('#F4F8FF'));
    p.outline(OL);
    p.rect(7, 24, 4, 1, hex('#C5D0DE'));
    p.rect(21, 24, 4, 1, hex('#9CA8BA'));
  }

  // 3. 勇者青铜盔：青铜宽盔 + 高扬蓝缨 + 铜盾额徽 + 铜绿边
  out.hlm_bronze_valor_helm = new Pix(32, 32);
  {
    const p = out.hlm_bronze_valor_helm;
    // 蓝缨（扇形向上飘）
    p.poly([[13, 8], [8, 4], [3, 5], [6, 1], [14, 1], [20, 5], [18, 10]], hex('#3D8FE8'), hex('#235B9E'));
    p.line(7, 4, 15, 5, hex('#8AD4FF'), 1);
    p.line(6, 6, 13, 7, hex('#63B6FF'), 1);
    const bronze = hex('#D9A552'), bronzeD = hex('#875826'), patina = hex('#4FB699');
    p.poly([[7, 26], [7, 13], [10, 7], [22, 7], [25, 13], [25, 26], [20, 26], [20, 19], [12, 19], [12, 26]], bronze, bronzeD);
    p.rect(6, 12, 20, 3, hex('#E8BA67'));
    p.rect(6, 14, 20, 1, patina);
    p.rect(10, 16, 12, 2, hex('#231C1E'));
    p.rect(15, 11, 2, 13, hex('#F3D488'));
    p.outline(OL);
    p.gem(16, 10, 2.4, 2.4, '#46B8FF', true);
  }

  // 4. 精钢战盔：后掠钢翼角 + 紫瞳窄面甲 + 额嵌紫晶
  out.hlm_steel_guard_helm = new Pix(32, 32);
  {
    const p = out.hlm_steel_guard_helm;
    // 后掠钢翼
    p.poly([[10, 12], [3, 4], [1, 5], [5, 14], [10, 17]], hex('#C8D6EA'), hex('#70809C'));
    p.poly([[22, 12], [29, 4], [31, 5], [27, 14], [22, 17]], hex('#9AAAC4'), hex('#55627D'));
    p.poly([[8, 26], [8, 11], [12, 5], [16, 3], [20, 5], [24, 11], [24, 26], [19, 28], [13, 28]], hex('#B7C5DA'), hex('#677692'));
    p.poly([[16, 3], [20, 5], [24, 11], [24, 26], [19, 28], [16, 28]], hex('#7D8DA8'));
    p.line(16, 4, 16, 25, hex('#EEF5FF'), 1);
    p.poly([[10, 13], [15, 14], [15, 16], [10, 15]], hex('#B66CFF'));
    p.poly([[22, 13], [17, 14], [17, 16], [22, 15]], hex('#B66CFF'));
    p.poly([[12, 20], [16, 22], [20, 20], [16, 26]], hex('#48536B'));
    p.outline(OL);
    p.gem(16, 9, 2.4, 2.8, '#B46CFF', true);
  }

  // 5. 龙角盔：黑铁面甲 + 双赤金弯角 + 熔火 T 缝 + 焰冠
  out.hlm_dragon_wrath_helm = new Pix(32, 32);
  {
    const p = out.hlm_dragon_wrath_helm;
    // 双弯角（金色尖→赤铜根）
    p.poly([[9, 14], [5, 10], [3, 4], [6, 5], [10, 10], [11, 14]], hex('#FFB84A'), hex('#C24620'));
    p.poly([[23, 14], [27, 10], [29, 4], [26, 5], [22, 10], [21, 14]], hex('#FFD064'), hex('#C24620'));
    // 面甲
    p.poly([[8, 27], [8, 12], [11, 6], [16, 4], [21, 6], [24, 12], [24, 27], [16, 29]], hex('#2D2533'), hex('#17121D'));
    // 顶部三焰冠
    p.poly([[12, 8], [11, 3], [14, 5], [16, 1], [18, 5], [21, 3], [20, 8]], hex('#F59A32'), hex('#B83E1B'));
    // 熔火 T 眼缝
    p.poly([[10, 15], [14, 16], [14, 23], [15, 23], [15, 16], [18, 16], [18, 23], [22, 15]], hex('#FF9E2C'));
    p.poly([[10, 15], [14, 16], [22, 15], [21, 17], [17, 17], [17, 24], [15, 24], [15, 17], [11, 17]], hex('#FFAE36'));
    p.poly([[10, 15], [15, 16], [22, 15], [21, 16.5], [16, 17.5], [11, 16.5]], hex('#FFD36B'));
    p.rect(15, 16, 2, 7, hex('#FFE58A'));
    p.outline(OL);
    p.gem(16, 11, 1.8, 1.8, '#FF5E22', true);
  }

  // 6. 不灭神冠：日冕五芒金冠 + 黑金面甲 + 白金十字光缝
  out.hlm_immortal_sovereign_helm = new Pix(32, 32);
  {
    const p = out.hlm_immortal_sovereign_helm;
    const gold = hex('#E6BE5C'), goldL = hex('#FFF0B8'), goldD = hex('#A87C2E');
    // 五道日冕冠刺
    p.poly([[5, 12], [4, 6], [8, 9], [9, 3], [13, 8], [16, 1], [19, 8], [23, 3], [24, 9], [28, 6], [27, 12]], gold, goldD);
    p.poly([[14, 8], [16, 1], [18, 8]], goldL);
    // 面甲与宽冠带
    p.poly([[8, 27], [8, 12], [24, 12], [24, 27], [16, 29]], hex('#272231'), hex('#16121F'));
    p.rect(7, 10, 18, 4, hex('#D8AA48'));
    p.rect(7, 10, 18, 1, goldL);
    p.rect(9, 15, 14, 1, gold);
    p.rect(10, 20, 2, 4, hex('#D8AA48'));
    p.rect(20, 20, 2, 4, hex('#D8AA48'));
    // 白金发光十字面纹
    p.rect(15, 15, 2, 11, hex('#FFF4D2'));
    p.rect(12, 18, 8, 1, hex('#FFE8A6'));
    p.outline(OL);
    p.gem(16, 12, 2.2, 2.2, '#FFF6DC', true);
  }

  return out;
}
