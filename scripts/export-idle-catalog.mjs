import { writeFileSync } from 'node:fs';
import { CATALOG, CATALOG_REGIONS, TIER_NAMES, catalogChance } from '../packages/shared/src/idleCatalog.js';
import { fresh, view } from '../apps/server/src/game/idle.js';

// 给策划核对。每个概率都以获得一件装备为条件，默认使用仅持有剑士的账号。
const stages = view(fresh('剑士', 0)).stages;
const roster = ['剑士'];
const field = { attack: '攻击', defense: '防御', hp: '生命' };
const rows = [['编号', '名称', '第几章', '地区', '套装', '阶位', '图鉴等级', '部位', '职业', '主属性', '蓝装基础下限',
  '第一关', '第一关概率', '第二关', '第二关概率', '第三关', '第三关概率', '区域首领概率']];
for (const item of CATALOG) {
  const { catalogId, name, region, set, tier, level, slot, job, stat, value } = item;
  const rate = (map, source) => (catalogChance(catalogId, map, roster, source) * 100).toFixed(6) + '%';
  rows.push([catalogId, name, region + 1, CATALOG_REGIONS[region].name, set, TIER_NAMES[tier], level,
    slot, job || '通用', field[stat], value, ...item.stages.flatMap(map => [stages[map].monster, rate(map)]),
    rate(item.stages[2], 'boss')]);
}
const contents = rows.map(row => row.map(x => '"' + String(x).replaceAll('"', '""') + '"').join(',')).join('\r\n');
writeFileSync(new URL('../docs/挂机版/远征素材/装备图鉴.csv', import.meta.url), '\uFEFF' + contents + '\r\n');
console.log('已导出', rows.length - 1, '种装备。概率基于仅持有剑士职业的阵容。');
