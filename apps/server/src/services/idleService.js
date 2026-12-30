import { randomUUID } from 'node:crypto';
import * as repo from '../db/repos/idleRepo.js';
import { findById } from '../db/repos/usersRepo.js';
import { fresh, migrateRoster, advance, act, view, power, drop, itemView, space, reserveLoot, gainExp, account as combatStats } from '../game/idle.js';

const BOSSES = [
  '赤晶狼王', '寒霜古龙', '熔狱魔君', '翡翠花后', '幽链典狱长',
  '深潮巨鲸', '黄沙法老', '天门圣使', '赤月大公', '雷舰之主',
  '晶骸女皇', '焚灯巨鬼', '玄泽龙君', '永夜棋王', '蚀星巨兽',
].map((name, id) => ({
  id, name, map: id * 3 + 2, unlock: id < 3 ? 0 : id * 3,
  power: [9000, 38000, 99000][id] ?? 184000 + (id - 3) * 51000,
}));
const DUNGEON_LIMIT = 3;
const RUN_PRICES = {boss:30,dungeon:20,resource:20};
const ROOMS = [
  { name: '暮松林', need: 9000, unlock: 0 },
  { name: '寒霜圣殿', need: 32000, unlock: 3 },
  { name: '熔岩遗迹', need: 85000, unlock: 6 },
];
const RESOURCES = [
  { id: 0, name: '金库护送', max: 3, goal: '护送金车', detail: '以全队生命、防御和战力抵御三波伏击。' },
  { id: 1, name: '经验试炼', max: 3, goal: '限时清场', detail: '八回合内清空敌阵，全队攻击越高，每名角色越容易获奖。' },
  { id: 2, name: '材料深渊', max: 2, goal: '攻守兼备', detail: '同时考验全队的攻击、生存和战力，取三者最低评分。' },
  { id: 3, name: '装备秘藏', max: 1, goal: '击破封印', detail: '以全队战力击破封印，独立抽取三件装备，需三格背包。' },
];
const DAY = 86_400_000;
const UTC8 = 8 * 3_600_000;

class Rejected extends Error {}
function check(ok, message) {
  if (!ok) throw new Rejected(message);
}

function gameplay(fn) {
  try {
    return fn();
  } catch (error) {
    if (error.constructor !== Error) throw error;
    throw new Rejected(error.message);
  }
}

function authorized(id) {
  return process.env.NODE_ENV !== 'production' &&
    (process.env.IDLE_TEST_USERS || '').split(',').some(value => value.trim() === String(id));
}

function loadState(json) {
  const s=JSON.parse(json);
  migrateRoster(s);
  return s;
}

// 启动时同步公开战力，离线玩家也按三人参战。保留时钟、交易与每日额度。
export function migrateAccounts() {
  repo.transaction(()=>{
    for(const row of repo.oldRosters()){
      const state=loadState(row.state);
      repo.save(row.user_id,state,profile(state));
    }
  });
}

function profile(s, total = power(s)) {
  const { job, lv } = s.heroes[s.main];
  return { job, level: lv, power: total, unlocked: s.unlocked, equipment: s.bag.filter(i => i.owner === s.main).map(itemView) };
}

// 向其他玩家交付物品或货款时不改变其在线时间与挂机时钟。
function deliver(id, state, text, at) {
  state.bagRevision = randomUUID();
  repo.save(id, state, profile(state));
  repo.notify(id, { id: randomUUID(), text, at });
}

function players({ test, now, day }, ids) {
  return repo.players(test, ids).map(row => {
    // 兼容原先只记前三名首领次数的当日存档。已用尽的 0 次不能被当成缺省值。
    const saved = row.day === day && row.runs ? JSON.parse(row.runs) : [];
    return {
      id: row.id, name: row.name || '无名侠客', guild: row.guild, wins: row.wins,
      unlocked: 0, ...JSON.parse(row.profile), online: now - row.seen < 30_000,
      runs: BOSSES.map(boss => saved[boss.id] ?? 3),
    };
  }).sort((a, b) => b.power - a.power || a.id - b.id);
}

function relationships(id) {
  const friends = [], incoming = [], outgoing = [];
  for (const { sender, receiver, accepted } of repo.friends(id)) {
    if (accepted) friends.push(sender === id ? receiver : sender);
    else if (receiver === id) incoming.push(sender);
    else outgoing.push(receiver);
  }
  return { friends, incoming, outgoing };
}

function dungeonRemaining({ s, day }) {
  return s.dungeonRuns?.day === day ? s.dungeonRuns.remaining : DUNGEON_LIMIT;
}

function world(ctx, snapshot, scope) {
  const { id: me, test } = ctx;
  const info = ctx.info ?? repo.account(me);
  const common = {
    me, ...relationships(me), invites: repo.invites(me),
    notice: info.notice ? JSON.parse(info.notice) : null,
    admin: Boolean(test && authorized(me)), test: Boolean(test),
  };
  // 挂机、装备和养成界面只需要自己、邀请和通知。旧客户端没有 scope，仍走原完整协议。
  if (scope === 'field') return {
    ...common, scope, players: [{ id: me, name: info.name || '无名侠客' }],
    guilds: [], market: [], chat: [],
  };
  const market = () => repo.market(test).map(order => ({ ...order, item: itemView(JSON.parse(order.item)) }));
  if (scope === 'market') return {
    ...common, scope, players: repo.marketNames(test, me), market: market(), guilds: [], chat: [],
  };
  const roster = players(ctx);
  const guild = roster.find(p => p.id === me).guild;
  return {
    ...common, runPrices:RUN_PRICES, runDay:ctx.day, scope, players: roster, guilds: repo.guilds(test),
    chat: !scope || scope === 'guild' ? repo.chat(me, guild, test) : [], bosses: BOSSES,
    dungeon: { remaining: dungeonRemaining(ctx), max: DUNGEON_LIMIT, rooms: ROOMS },
    resources: resources(snapshot, ctx.day),
    market: scope ? [] : market(),
  };
}

// 层级、守卫和奖励只看最高解锁关卡。回到低阶地图挂机不影响副本，也不会刷新额度。
function resources(s, day) {
  const map = s.unlocked;
  const tier = Math.floor(map / 3) + 1;
  const base = s.stages[(tier - 1) * 3].need;
  const guard = s.hp + 2 * s.defense + Math.round(s.power * 0.12);
  const burst = s.attack * 8;
  const balance = Math.min(s.power, s.attack * 5, guard * 3);
  const values = [guard, burst, balance, s.power];
  const targets = [3 * Math.ceil(base / 10), Math.ceil(base * 1.5), Math.ceil(base * 0.8), base];
  const prizes = [
    { gold: tier * 20000 },
    { exp: tier * 1800 },
    { stone: tier * 10, gem: tier * 3, food: tier * 4, luck: 3, ward: 1, spirit: 1 },
    { items: 3 },
  ];
  return RESOURCES.map(room => ({
    ...room, tier, map, power: values[room.id], need: targets[room.id],
    remaining: s.resourceRuns?.day === day ? s.resourceRuns.remaining[room.id] : room.max,
    rewards: { gold: 0, exp: 0, stone: 0, gem: 0, food: 0, items: 0, ...prizes[room.id] },
  }));
}

function buyRun(ctx,a) {
  const {id,s,day}=ctx;
  check(Number.isInteger(a.index) && a.index>=0 && ['boss','dungeon','resource'].includes(a.kind),'请选择挑战');
  check(a.day===day && a.cost===RUN_PRICES[a.kind],'购买日期或价格已变化，请重新确认');
  check(s.dia>=a.cost,'流通钻石不足');
  let name,remaining;
  if(a.kind==='boss'){
    const boss=BOSSES[a.index];
    check(boss && s.unlocked>=boss.unlock,'首领未解锁');
    const {runs}=players(ctx,[id])[0];
    remaining=++runs[a.index];
    repo.saveRuns(id,day,runs);
    name=boss.name;
  }else if(a.kind==='resource'){
    const rooms=resources(view(s),day);
    const room=rooms[a.index];
    check(room,'未找到资源副本');
    remaining=++room.remaining;
    s.resourceRuns={day,remaining:rooms.map(r=>r.remaining)};
    name=room.name;
  }else{
    const room=ROOMS[a.index];
    check(room && s.unlocked>=room.unlock,'副本未解锁');
    remaining=dungeonRemaining(ctx)+1;
    s.dungeonRuns={day,remaining};
    name='普通副本';
  }
  s.dia-=a.cost;
  return name+'次数 +1 · 今日剩余 '+remaining+' 次';
}

function resource({ s, day }, a) {
  const rooms = resources(view(s), day);
  const room = rooms.find(r => r.id === a.id);
  check(room, '找不到这个资源副本');
  check(room.remaining > 0, '今日' + room.name + '次数已用完');
  const { power, need, tier, map, rewards } = room;
  if (power < need) {
    return {
      win: false, power, need, tier, map, items: [],
      rewards: { gold: 0, exp: 0, stone: 0, gem: 0, food: 0, items: 0 },
      msg: room.goal + '还差 ' + (need - power) + ' 点，本次不扣次数',
    };
  }
  // 金币、经验、材料不占背包。秘藏在抽取前一次验证全部空位。
  const plan = reserveLoot(s, rewards.items);
  const { missing } = plan.preview;
  check(missing <= 0, '请再腾出 ' + missing + ' 格背包，本次不扣次数');
  const items = Array.from({ length: rewards.items }, () => drop({ ...s, map }, 'boss'));
  plan.commit();
  s.bag.push(...items);
  if (rewards.exp) gainExp(s, rewards.exp);
  for (const key of ['gold', 'stone', 'gem', 'food','luck','ward','spirit']) if (rewards[key]) s[key] = (s[key] ?? 0) + rewards[key];
  room.remaining--;
  s.resourceRuns = { day, remaining: rooms.map(r => r.remaining) };
  return { win: true, power, need, tier, map, items: items.map(itemView), rewards, msg: room.name + '成功，奖励已到账' };
}

function social(ctx, a) {
  const { id, test, now } = ctx;
  const invites = repo.invites(id);
  const ids = new Set([id]);
  if (Number.isSafeInteger(a.id) && a.id > 0) ids.add(a.id);
  if (a.type === 'accept') {
    const invite = invites.find(i => i.id === a.id);
    if (invite) ids.add(invite.from);
  }
  if (a.type === 'fight') {
    for (const i of invites) if (i.from === id && i.accepted && i.boss === a.boss) ids.add(i.to);
  }
  const roster = players(ctx, [...ids]);
  const me = roster.find(p => p.id === id);
  const other = roster.find(p => p.id === a.id && p.id !== id);
  const { friends, incoming, outgoing } = relationships(id);
  const guilds = a.type === 'guildCreate' || a.type === 'guildJoin' ? repo.guilds(test) : [];
  switch (a.type) {
    case 'friendAdd':
      check(other, '找不到该玩家');
      check(!friends.includes(a.id), '已是好友');
      check(!outgoing.includes(a.id), '已发送申请');
      check(!incoming.includes(a.id), '对方已向你发来申请，请先处理');
      repo.requestFriend(id, a.id);
      return '已发送好友申请';
    case 'friendAccept':
    case 'friendReject':
      check(incoming.includes(a.id), '申请不存在或已处理');
      if (a.type === 'friendAccept') {
        repo.acceptFriend(a.id, id);
        return '已成为好友';
      }
      repo.removeFriend(a.id, id);
      return '已拒绝申请';
    case 'friendRemove':
      check(friends.includes(a.id), '好友不存在');
      repo.removeFriend(id, a.id);
      if (!me.guild || me.guild !== other.guild) {
        for (const i of invites) if (i.from === a.id || i.to === a.id) repo.reject(i.id);
      }
      return '已删除好友';
    case 'guildCreate': {
      check(!me.guild, '请先退出当前战盟');
      const name = typeof a.name === 'string' ? a.name.trim() : '';
      check(name.length >= 2 && name.length <= 12, '战盟名称应为 2 至 12 个字');
      check(!guilds.some(g => g.name === name), '该战盟名称已有人使用');
      repo.joinGuild(id, repo.createGuild(name, test));
      return '战盟创建成功';
    }
    case 'guildJoin':
      check(!me.guild, '请先退出当前战盟');
      check(guilds.some(g => g.id === a.id), '找不到该战盟');
      repo.joinGuild(id, a.id);
      return '已加入战盟';
    case 'guildLeave':
      check(me.guild, '尚未加入战盟');
      check(a.id === undefined || a.id === me.guild, '所在战盟已变更，请刷新后重试');
      repo.leaveGuild(id, me.guild);
      for (const i of invites) if (!friends.includes(i.from === id ? i.to : i.from)) repo.reject(i.id);
      return '已退出战盟';
    case 'chat': {
      const text = typeof a.text === 'string' ? a.text.trim() : '';
      check(text && text.length <= 120, '消息应为 1 至 120 个字');
      check(['world', 'guild', 'dm'].includes(a.channel), '频道不存在');
      if (a.channel === 'guild') check(me.guild, '尚未加入战盟');
      if (a.channel === 'dm') check(friends.includes(a.to), '请先添加对方为好友');
      repo.send(id, a.channel === 'dm' ? a.to : null, a.channel === 'guild' ? me.guild : null,
        test, a.channel, text, now);
      return '已发送';
    }
    case 'arena': {
      check(other, '找不到对手');
      const win = me.power >= other.power;
      if (win) repo.arenaWin(id);
      return { win, msg: win ? '切磋胜利' : '惜败一局' };
    }
    default:
      return party(ctx, a, me, roster, friends, invites);
  }
}

function party(ctx, a, me, roster, friends, invites) {
  const { id, now, day } = ctx;
  const invitation = invites.find(i => i.id === a.id);
  if (a.type === 'reject' || a.type === 'cancelInvite') {
    check(invitation && (a.type === 'reject' ? invitation.to : invitation.from) === id, '无权操作或邀请已失效');
    repo.reject(invitation.id);
    return invitation.accepted ? '已解除组队' : '已取消邀请';
  }
  const helping = list => list.some(i => i.to === id && i.accepted);
  const ally = player => player && (friends.includes(player.id) ||
    (me.guild && me.guild === player.guild && player.id !== id));
  if (a.type === 'accept') {
    check(invitation && invitation.to === id && !invitation.accepted, '邀请不存在或已处理');
    const { boss, from } = invitation;
    const leader = roster.find(p => p.id === from);
    check(ally(leader), '只能加入好友或战盟成员的队伍');
    check(me.unlocked >= BOSSES[boss].unlock && leader.unlocked >= BOSSES[boss].unlock, '队伍中有玩家尚未解锁该区域');
    check(me.runs[boss] && leader.runs[boss], '今日挑战次数已用完');
    check(!invites.some(i => i.accepted), '请先退出已有队伍');
    const team = repo.invites(from).filter(i => i.accepted);
    check(!team.some(i => i.to === from), '队长正在其他队伍助战');
    check(team.filter(i => i.boss === boss).length < 2, '队伍已满');
    repo.accept(invitation.id);
    return '已入队，等待队长开战';
  }
  const boss = BOSSES.find(b => b.id === a.boss);
  check(boss, '无此首领');
  check(me.unlocked >= boss.unlock, '请先解锁该区域的第一关');
  check(me.runs[boss.id] > 0, '今日挑战次数已用完');
  check(!helping(invites), '已加入队伍，请先退出助战');
  const sent = invites.filter(i => i.from === id && i.boss === boss.id);
  const joined = sent.filter(i => i.accepted);
  if (a.type === 'invite') {
    const player = roster.find(p => p.id === a.id);
    check(ally(player), '只能邀请好友或战盟成员');
    check(player.unlocked >= boss.unlock, '队友尚未解锁该区域');
    check(player.runs[boss.id] > 0, '队友今日挑战次数已用完');
    check(joined.length < 2, '队伍已满');
    check(!sent.some(i => i.to === player.id), '已邀请该玩家');
    // 有效十分钟，到上海时间次日零点必须重新同意。
    repo.invite(id, player.id, boss.id, Math.min(now + 600_000, (day + 1) * DAY - UTC8));
    return '已发送首领邀请';
  }
  if (a.team !== undefined) {
    check(Array.isArray(a.team) && a.team.length === joined.length && joined.every(i => a.team.includes(i.id)),
      '队伍已变化，请确认最新队员后再挑战');
  }
  const group = [me];
  for (const i of joined) {
    const player = roster.find(p => p.id === i.to);
    check(ally(player) && player.runs[boss.id], '队员已无法助战，请重新组队');
    group.push(player);
  }
  return fight(ctx, boss, group);
}

function fight({ id, s, now, day }, boss, group) {
  const party = group.map(player => ({
    player, state: player.id === id ? s : loadState(repo.account(player.id).state),
  }));
  check(party.every(p => p.state.unlocked >= boss.unlock), '队伍中有玩家尚未解锁该区域');
  const total = party.reduce((sum, p) => sum + power(p.state), 0);
  repo.disband(id, boss.id);
  if (total < boss.power) {
    for (const mate of group.slice(1)) {
      repo.notify(mate.id, { id: randomUUID(), at: now, text: boss.name + '挑战失败，未扣次数' });
    }
    return { win: false, power: total, drops: [], msg: '战力不足，未扣次数' };
  }
  for (const { player, state } of party) {
    const plan = reserveLoot(state, 1);
    check(!plan.preview.missing, player.name + '的背包已满，请整理后再挑战');
    plan.commit();
  }
  const scale = boss.id + 1;
  const rewards = { gold: scale * 5000, stone: scale * 3, gem: scale, food: scale * 2, exp: scale * 100 };
  const drops = party.map(({ player, state }) => {
    const item = drop({ ...state, map: boss.map }, 'boss');
    state.bag.push(item);
    // 助战可能发生在队友离线期间。即时发奖并更新榜单，但不让新等级追溯加速上一段挂机。
    if (player.id !== id && !state.pending && now > state.last) {
      state.beforeAssist = { heroes: structuredClone(state.heroes), exp: rewards.exp };
    }
    gainExp(state, rewards.exp);
    for (const key of ['gold', 'stone', 'gem', 'food']) state[key] += rewards[key];
    player.runs[boss.id]--;
    repo.saveRuns(player.id, day, player.runs);
    if (!player.runs[boss.id]) repo.clearSpentInvites(player.id, boss.id);
    if (player.id !== id) deliver(player.id, state, '助战击败' + boss.name + '，获得 ' + item.name + ' +' + item.lv, now);
    return { name: player.name, item: itemView(item) };
  });
  return { win: true, power: total, drops, rewards, msg: '讨伐成功，战利品已入包' };
}

// 副本共用单独的每日额度。影像只读取已公开战力，不推进对手时钟或改动其存档。
function dungeon(ctx, a) {
  const { s, day } = ctx;
  const room = Number.isInteger(a.room) && ROOMS[a.room];
  check(room, '找不到这个副本');
  check(s.unlocked >= room.unlock, '请先解锁' + room.name + '的第一关');
  const remaining = dungeonRemaining(ctx);
  check(remaining > 0, '今日副本次数已用完');
  let rivalPower = null;
  if (a.id !== undefined) {
    check(Number.isSafeInteger(a.id) && a.id !== ctx.id, '请选择另一位玩家的阵容影像');
    const rival = repo.account(a.id);
    check(rival?.test === ctx.test, '找不到这位玩家的阵容影像');
    rivalPower = JSON.parse(rival.profile).power;
  }
  const total = power(s);
  if (total < room.need) {
    return {
      win: false, duelWin: null, item: null, power: total, rivalPower,
      rewards: { gold: 0, gem: 0, food: 0, boundDia: 0 },
      msg: '还差 ' + (room.need - total) + ' 战力才能击败守卫，本次未扣次数',
    };
  }
  const plan = reserveLoot(s, 1);
  check(!plan.preview.missing, '请先腾出 1 格背包');
  plan.commit();
  const scale = a.room + 1;
  const duelWin = rivalPower === null ? null : total >= rivalPower;
  const rewards = { gold: scale * 4000, gem: scale * 2, food: scale * 4, boundDia: duelWin ? scale * 20 : 0 };
  const item = drop({ ...s, map: room.unlock + 1 }, 'boss');
  s.bag.push(item);
  for (const [key, amount] of Object.entries(rewards)) s[key] += amount;
  s.dungeonRuns = { day, remaining: remaining - 1 };
  const msg = duelWin === null ? '副本通关，战利品已入包' :
    duelWin ? '通关并战胜影像，额外获得 ' + rewards.boundDia + ' 绑定钻石' : '影像切磋惜败，通关奖励已入包';
  return { win: true, duelWin, item: itemView(item), power: total, rivalPower, rewards, msg };
}

function market({ id, test, s, now }, a) {
  if (a.type === 'list') {
    const index = s.bag.findIndex(i => i.id === a.id);
    check(index >= 0, '背包中没有这件装备');
    const item = s.bag[index];
    check(!item.bound && item.owner === -1, '已穿戴或绑定的装备不能上架');
    check(['gold', 'dia'].includes(a.currency), '仅支持金币或流通钻石');
    check(Number.isSafeInteger(a.price) && a.price > 0 && a.price <= 999999999, '请输入 1 至 999999999 的整数价格');
    repo.list(id, item, a.price, a.currency);
    s.bag.splice(index, 1);
    return '装备已上架';
  }

  check(Number.isSafeInteger(a.id), '订单编号无效');
  const order = repo.order(a.id, test);
  check(order, '装备已成交或下架');
  check(space(s) > 0, '请先腾出 1 格背包');
  const { seller, currency, price } = order;
  const item = JSON.parse(order.item);
  if (a.type === 'cancel') {
    check(seller === id, '只能撤回自己的装备');
  } else {
    check(seller !== id, '不能购买自己的装备');
    check(s[currency] >= price, '余额不足');
    const owner = loadState(repo.account(seller).state);
    check(Number.isSafeInteger(owner[currency] + price), '卖家余额已达上限');
    item.purchased = true;
    s[currency] -= price;
    owner[currency] += price;
    deliver(seller, owner, item.name + '已售出，收到 ' + price + (currency === 'gold' ? ' 金币' : ' 钻石'), now);
  }
  s.bag.push(item);
  repo.unlist(order.id);
  return a.type === 'cancel' ? '装备已撤回' : '购买成功';
}

function dispatch(ctx, a) {
  switch (a.type) {
    case 'create':
      check(!ctx.s, '此账号已有角色');
      ctx.s = gameplay(() => fresh(a.job, ctx.now));
      ctx.s.bagRevision = randomUUID();
      repo.create(ctx.id, ctx.test, ctx.s, profile(ctx.s), ctx.now);
      return '角色已创建';
    case 'buyRun':return buyRun(ctx,a);
    case 'adminGrant':
      check(ctx.test && authorized(ctx.id), '仅限已授权的测试账号');
      ctx.s.gold += 1_000_000;
      ctx.s.dia += 10_000;
      return '已发放测试金币和钻石';
    case 'friendAdd': case 'friendAccept': case 'friendReject': case 'friendRemove':
    case 'guildCreate': case 'guildJoin': case 'guildLeave': case 'chat': case 'arena':
    case 'invite': case 'accept': case 'reject': case 'cancelInvite': case 'fight':
      return social(ctx, a);
    case 'dungeon':
      return dungeon(ctx, a);
    case 'resource':
      return resource(ctx, a);
    case 'list': case 'cancel': case 'buy':
      return market(ctx, a);
    default:
      return gameplay(() => act(ctx.s, a, ctx.now));
  }
}

// 客户端重试同一条写命令时只取回结果，仍配上本次请求时最新的存档和世界。
function write(ctx, a) {
  const { id, now } = ctx;
  const key = a.requestId;
  const command = JSON.stringify(a, Object.keys(a).filter(k => k !== 'scope' && k !== 'bagRevision').sort());
  if (key) {
    const old = repo.receipt(id, key);
    if (old) {
      check(command === old.command, '请求编号已用于其他操作');
      return JSON.parse(old.result);
    }
  }
  const oldSize = ctx.s?.bag.length;
  const value = dispatch(ctx, a);
  if (a.type !== 'create') {
    if (oldSize !== ctx.s.bag.length || ['main','swapReserve','equip','unequip','upgrade','add','gem'].includes(a.type)) {
      ctx.s.bagRevision = randomUUID();
    }
    repo.save(id, ctx.s, profile(ctx.s), now);
  }
  const result = typeof value === 'string' ? { msg: value } : value;
  if (key) repo.record(id, key, command, result);
  return result;
}

export function idleRequest(id, a) {
  if (typeof a?.type !== 'string' || !a.type || JSON.stringify(a).length > 4096 ||
      (a.requestId !== undefined && (typeof a.requestId !== 'string' || !a.requestId || a.requestId.length > 128))) {
    return { error: '请求格式有误' };
  }
  return repo.transaction(() => {
    const now = Date.now();
    const account = repo.account(id);
    if (!account && !findById(id)) return { error: '账号不存在，请重新登录' };
    if (!account && a.type === 'sync') return { s: null, world: null, msg: '' };
    if (!account && a.type !== 'create') return { error: '请先创建角色' };
    const ctx = {
      id, now, day: Math.floor((now + UTC8) / DAY),
      info: account,
      test: account?.test ?? Number(authorized(id)),
      s: account ? loadState(account.state) : null,
    };
    const scope = ['field','guild','market','social'].includes(a.scope) ? a.scope : undefined;
    // 仅本人同步可复用已确认的背包前缀。换装、交易、其他设备领取或收取助战奖励后版本失效。
    let append = scope && a.type === 'sync' && ctx.s?.bagRevision && a.bagRevision === ctx.s.bagRevision;
    let bagStart = append ? ctx.s.bag.length : 0;
    let stats;
    if (ctx.s) {
      const length = ctx.s.bag.length;
      const assist = ctx.s.beforeAssist;
      if (assist) {
        ctx.s.heroes = assist.heroes;
        delete ctx.s.beforeAssist;
      }
      advance(ctx.s, now);
      if (append && ctx.s.bagRevision !== a.bagRevision) {
        append = false;
        bagStart = 0;
      }
      if (assist) gainExp(ctx.s, assist.exp);
      if (!ctx.s.bagRevision || length !== ctx.s.bag.length) ctx.s.bagRevision = randomUUID();
      if (a.type === 'sync') stats = combatStats(ctx.s);
      repo.save(id, ctx.s, profile(ctx.s, stats?.power), now);
    }
    repo.expire(now);
    try {
      const result = a.type === 'sync' ? { msg: '' } : repo.attempt(() => write(ctx, a));
      const snapshot = view(ctx.s, bagStart, stats);
      const nextWorld = world(ctx, snapshot, scope);
      if (append) {
        snapshot.bagStart = bagStart;
        delete snapshot.stages;
        delete snapshot.unlockAt;
      }
      return { s: snapshot, world: nextWorld, ...result };
    } catch (err) {
      if (err instanceof Rejected) return { error: err.message };
      throw err;
    }
  });
}
