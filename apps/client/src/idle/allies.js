import './allies.css';

// 两张动作图集的行与翅膀图集的列相同。只把这些固定值写入 HTML。
const jobs = ['剑士', '弓箭手', '魔法师'];
const classes = ['sword', 'bow', 'staff'];
const tier = item => item?.lv >= 11 ? ' brilliant' : item?.lv >= 4 ? ' glowing' : '';
const format = power => power.toLocaleString('en-US');

export function allies(s) {
  const team = s.heroes.map((hero, index) => ({ hero, index }))
    .filter(({ index }) => index !== s.main).slice(0, 2);
  if (!team.length) return '';

  let total = 0;
  const units = team.map(({ hero, index }) => {
    const row = jobs.indexOf(hero.job);
    const worn = s.bag.filter(item => item.owner === index);
    const weapon = worn.find(item => item.slot === '武器');
    const armor = worn.find(item => item.slot === '铠甲');
    const wings = worn.find(item => item.slot === '翅膀');
    const pose = !weapon ? ' unarmed' : weapon.icon === 10 ? ' ember-blade' : '';
    const power = Number(hero.power);
    total += power;
    const label = '角色 ' + (index + 1) + ' · ' + jobs[row] + (weapon ? ' 持械' : ' 徒手')
      + (armor ? ' 有铠甲' : '') + (wings ? ' 有翅膀' : '') + ' · 战力 ' + format(power);
    return `<div class="battle-ally ally-${classes[row]}${pose}" role="img" aria-label="${label}" style="--ally-row:${row * 50}%">
      <i class="ally-shadow"></i>
      ${wings ? `<i class="ally-wings${tier(wings)}"></i>` : ''}
      <i class="ally-pose"></i>
      ${armor ? `<i class="ally-guard${tier(armor)}"></i>` : ''}
      <i class="ally-flash${tier(weapon)}"></i>
    </div>`;
  }).join('');

  // 个人面板战力已经包含装备和套装。主角与宠物不计入这行协战小计。
  return `<div class="battle-allies allies-${team.length}" role="group" aria-label="协战阵容">
    ${units}
    <span class="allies-power">协战战力 <b>+${format(total)}</b></span>
  </div>`;
}
