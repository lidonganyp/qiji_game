// 横屏交互稿专用的本地样例。价格、强化消耗和首领奖励不参与正式游戏结算。
// eslint-disable-next-line no-unused-vars -- 由同一页面后续的普通脚本读取
const demo = (() => {
  'use strict';
  const saveKey = 'qiji:landscape-prototype:1';
  const slots = ['武器', '铠甲', '翅膀', '头盔', '护手', '战靴', '戒指', '项链', '武器', '武器', '武器', '铠甲'];

  function gear(id, icon, name, lv, base, quality, affix, equipped = false) {
    return { id, name, icon, slot: slots[icon], lv, base, quality, affix, equipped, bound: equipped };
  }

  function fresh() {
    return {
      gold: 528600, dia: 3280, boundDia: 860, stone: 68, exp: 0, claimed: false,
      bag: [
        gear('sword', 0, '星辉圣剑', 11, 16800, 'orange', '卓越一击 +12%', true),
        gear('armor', 1, '天穹圣铠', 11, 14000, 'orange', '伤害减免 +8%', true),
        gear('wings', 2, '霜星之翼', 11, 14000, 'orange', '伤害加成 +10%', true),
        gear('helmet', 3, '银月战盔', 8, 8200, 'purple', '生命上限 +6%', true),
        gear('gloves', 4, '银月护手', 7, 6500, 'purple', '攻击速度 +5%', true),
        gear('boots', 5, '银月战靴', 8, 7800, 'purple', '闪避率 +5%', true),
        gear('ring', 6, '月影指环', 5, 4600, 'blue', '暴击率 +3%', true),
        gear('amulet', 7, '星辰吊坠', 9, 8400, 'purple', '暴击伤害 +10%', true),
        gear('spare1', 8, '翠羽长弓', 7, 10200, 'purple', '攻击速度 +7%'),
        gear('spare2', 9, '暮光法杖', 8, 11800, 'purple', '魔法攻击 +9%'),
        gear('spare3', 10, '赤焰巨剑', 6, 14200, 'orange', '破甲 +12%'),
      ],
      offline: [
        gear('reward1', 6, '星誓之戒', 10, 8900, 'orange', '卓越一击 +10%'),
        gear('reward2', 11, '夜幕战铠', 6, 9100, 'purple', '伤害减免 +6%'),
        gear('reward3', 4, '流风护手', 4, 5600, 'blue', '攻击速度 +4%'),
      ],
      market: [
        { ...gear('sale1', 10, '熔日之刃', 12, 17600, 'orange', '卓越一击 +14%'), price: 880 },
        { ...gear('sale2', 8, '森语长弓', 9, 13800, 'orange', '暴击率 +10%'), price: 580 },
        { ...gear('sale3', 9, '幻月权杖', 8, 11700, 'purple', '魔法攻击 +8%'), price: 320 },
        { ...gear('sale4', 7, '夜星吊坠', 10, 9800, 'orange', '暴击伤害 +15%'), price: 460 },
        { ...gear('sale5', 11, '深渊战甲', 9, 12600, 'purple', '生命上限 +8%'), price: 290 },
        { ...gear('sale6', 5, '霜翼战靴', 7, 7900, 'purple', '闪避率 +7%'), price: 190 },
      ],
      own: [],
      team: [],
      players: [
        { id: 'star', name: '星河', kind: '好友', runs: 1, power: 271850, job: '弓箭手' },
        { id: 'wind', name: '长风', kind: '战盟', runs: 2, power: 247600, job: '魔法师' },
        { id: 'raven', name: '夜鸦', kind: '好友', runs: 0, power: 263100, job: '剑士' },
      ],
      runs: 3,
    };
  }

  function load() {
    try {
      const saved = JSON.parse(globalThis.localStorage?.getItem(saveKey) || 'null');
      if (saved && ['bag', 'offline', 'market', 'own', 'team', 'players'].every(k => Array.isArray(saved[k]))) {
        return saved;
      }
    } catch { /* 本地文件预览也允许禁用存储。 */ }
    return fresh();
  }

  let s = load();
  const fail = msg => ({ ok: false, msg });
  function done(msg, extra) {
    try {
      globalThis.localStorage?.setItem(saveKey, JSON.stringify(s));
    } catch { /* 存储不可用时继续保留内存中的演示进度。 */ }
    return { ok: true, msg, ...extra };
  }

  const current = slot => s.bag.find(i => i.equipped && i.slot === slot) || null;
  const itemPower = i => i ? Math.round(i.base * (10 + i.lv) / 10) : 0;
  const preview = i => i ? itemPower({ ...i, lv: Math.min(15, i.lv + 1) }) : 0;
  // 样例账号的角色基础与其他成长战力为 129,610，初始八件装备合计 156,790。
  const power = () => s.bag.reduce((total, i) => total + (i.equipped ? itemPower(i) : 0), 129610);
  const nextCost = i => !i || i.lv >= 15 ? { gold: 0, stone: 0 }
    : { gold: (i.lv + 1) * 1200, stone: 1 + Math.floor(i.lv / 3) };
  const recycle = i => i.quality === 'orange'
    ? { gold: 0, dia: Math.floor(itemPower(i) / 500) }
    : { gold: Math.floor(itemPower(i) / 2), dia: 0 };

  function rollDrop(player) {
    const pick = list => list[Math.floor(Math.random() * list.length)];
    const icons = { 剑士: 10, 弓箭手: 8, 魔法师: 9 };
    const preferred = icons[player.job];
    const icon = pick([10, 8, 9, 11, 6, 7, preferred, preferred, preferred]);
    const name = { 10: '龙焰巨剑', 8: '霜月长弓', 9: '极夜法杖', 11: '寒霜战铠', 6: '冰魄之戒', 7: '龙息项链' }[icon];
    const quality = pick(['orange', 'purple']);
    const affix = pick(['暴击率 +8%', '卓越一击 +10%', '生命上限 +8%', '伤害减免 +6%']);
    return gear('boss-' + s.runs + '-' + player.id, icon, name, pick([7, 8, 9, 10]),
      quality === 'orange' ? 14200 : 10500, quality, affix);
  }

  const playerById = id => s.players.find(p => p.id === id);
  function fight() {
    if (s.runs <= 0) return fail('今日挑战次数已用完');
    const allies = s.team.map(playerById);
    if (allies.some(p => !p || p.runs <= 0)) return fail('有队员已无挑战次数');
    const party = [{ id: 'me', name: '暮刃', job: '剑士' }, ...allies];
    const drops = party.map(p => ({ name: p.name, item: rollDrop(p) }));
    s.runs--;
    allies.forEach(p => p.runs--);
    s.team = [];
    s.bag.push(drops[0].item);
    return done('首领已被击败，奖励已入包', { drops });
  }

  function act(action, payload) {
    if (action === 'claim') {
      if (s.claimed) return fail('离线收益已领取');
      const items = s.offline.map(i => ({ ...i }));
      s.bag.push(...items);
      s.gold += 86400;
      s.exp += 124800;
      s.stone += 12;
      s.claimed = true;
      return done('离线收益已领取，挂机已恢复', { items });
    }
    if (action === 'fight') return fight();
    if (action === 'invite' || action === 'leave') {
      const player = playerById(payload);
      if (!player) return fail('未找到玩家');
      const index = s.team.indexOf(player.id);
      if (action === 'leave') {
        if (index < 0) return fail('玩家未在队伍中');
        s.team.splice(index, 1);
        return done(player.name + '已离队');
      }
      if (!s.runs || !player.runs) return fail('今日挑战次数已用完');
      if (index >= 0) return fail('已在队伍中');
      s.team.push(player.id);
      return done(player.name + '已接受邀请');
    }
    if (action === 'buy' || action === 'cancel') {
      const listings = action === 'buy' ? s.market : s.own;
      const index = listings.findIndex(i => i.id === payload);
      if (index < 0) return fail('商品已下架');
      const item = listings[index];
      if (action === 'buy') {
        if (s.dia < item.price) return fail('钻石不足');
        s.dia -= item.price;
      }
      listings.splice(index, 1);
      delete item.price;
      s.bag.push(item);
      return done(action === 'buy' ? '购买成功，装备已入包' : '已下架，装备已退回', { item });
    }

    const id = action === 'list' ? payload?.id : payload;
    const index = s.bag.findIndex(i => i.id === id);
    if (index < 0) return fail('背包中未找到该装备');
    const item = s.bag[index];
    switch (action) {
      case 'equip': {
        if (item.equipped) return fail('已经穿戴');
        const replaced = current(item.slot);
        if (replaced) replaced.equipped = false;
        item.bound = true;
        item.equipped = true;
        return done('已穿戴并绑定 ' + item.name, { item, replaced });
      }
      case 'unequip':
        if (!item.equipped) return fail('该装备未穿戴');
        item.equipped = false;
        return done('已卸下 ' + item.name, { item });
      case 'upgrade': {
        if (item.lv >= 15) return fail('已达到最高强化等级');
        const cost = nextCost(item);
        if (s.gold < cost.gold) return fail('金币不足');
        if (s.stone < cost.stone) return fail('强化石不足');
        s.gold -= cost.gold;
        s.stone -= cost.stone;
        item.lv++;
        return done('强化成功 · ' + item.name + ' +' + item.lv, { item });
      }
      case 'sell': {
        if (item.equipped) return fail('请先卸下装备');
        const reward = recycle(item);
        s.bag.splice(index, 1);
        s.gold += reward.gold;
        s.dia += reward.dia;
        return done('回收成功', reward);
      }
      case 'list': {
        if (item.equipped || item.bound) return fail('已绑定装备无法上架');
        const price = Number(payload.price);
        if (!Number.isSafeInteger(price) || price < 1) return fail('请输入正整数价格');
        s.bag.splice(index, 1);
        item.price = price;
        s.own.push(item);
        return done('已上架 ' + item.name, { item });
      }
      default: return fail('未知操作');
    }
  }

  return {
    get s() { return s; },
    power, itemPower, preview, current, nextCost, recycle, act,
    reset() {
      s = fresh();
      return done('已恢复初始体验进度');
    },
  };
})();
