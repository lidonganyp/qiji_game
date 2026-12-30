import './social.css';

import { wardrobe, visibleSlots } from './wardrobe.js';
const currencies = { gold: 13, dia: 14 };
const quality = { orange: '传说', purple: '史诗', blue: '稀有' };
const empty = text => `<p class="empty">${text}</p>`;
const channels = { world: '世界', guild: '战盟', dm: '私聊' };
const bossArt = ["wolfboss","boss","fireboss","lord4","lord5","lord6","lord7","lord8","lord9","lord10","lord11","lord12","lord13","lord14","lord15"];

export function social(ctx) {
  const {
    s, hue, world: w, ui, btn, face, fmt, art, tile, amount, back, head, icon,
    esc, dialog, close, toast, go, render, send,
  } = ctx;
  if (!w?.players?.length) return { page: () => '', handle: () => false };
  const view = ui.soc ??= {};
  const player = id => w.players.find(p => p.id === id);
  const me = player(w.me);
  const others = w.players.filter(p => p.id !== w.me);
  const guild = w.guilds.find(g => g.id === me?.guild);
  const friend = id => w.friends.includes(id);
  const nameOf = id => esc(player(id)?.name ?? '旅人');
  const cancel = () => btn('close', '取消', 'cta white');
  const short = (action, text, id, disabled = false, white = false) =>
    btn('soc-' + action, text, white ? 'cta short white' : 'cta short', id, disabled);
  const tabs = (action, labels, current) =>
    '<div class="tabs">' + Object.entries(labels).map(([value, label]) =>
      btn('soc-' + action, label, value === current ? 'on' : '', value)).join('') + '</div>';
  const select = changes => {
    Object.assign(view, changes);
    render();
  };

  // 左侧名册和右侧频道分别保留选中状态，私聊始终绑定具体好友。
  function contact(p) {
    if (friend(p.id)) return short('dm', '私聊', p.id);
    if (w.incoming.includes(p.id)) return short('friendAccept', '同意', p.id);
    const pending = w.outgoing.includes(p.id);
    return short('friendAdd', pending ? '已申请' : '加好友', p.id, pending, true);
  }

  function person(p, controls = '', detail = '') {
    return `<div class="ally soc-person">
      ${btn('soc-profile', face(p.job, 62), 'soc-face', p.id, false, '查看装备')}
      <div class="grow"><div class="soc-title"><b>${esc(p.name)}</b><small class="${p.online ? 'green' : ''}">${p.online ? '在线' : '离线'}</small></div>
        <p>${detail || esc(p.job) + ' · 战力 ' + fmt(p.power)}</p></div>${controls}
    </div>`;
  }

  function directory(tab) {
    if (tab === 'guild') {
      if (!guild) return `<div class="row soc-caption"><h3>选择战盟</h3>${short('new', '创建战盟')}</div>
        <div class="keep soc-list">${w.guilds.map(g => `<div class="ally">
          ${icon(3, 63, true)}<div class="grow"><b>${esc(g.name)}</b><p>盟主 · ${nameOf(g.leader)}</p></div>
          ${short('guildJoin', '加入', g.id)}</div>`).join('') || empty('还没有战盟，创建一个招募伙伴吧。')}</div>`;
      const members = w.players.filter(p => p.guild === guild.id);
      return `<div class="row soc-caption"><h3>${esc(guild.name)} · ${members.length} 人</h3>${short('leave', '退出', '', false, true)}</div>
        <div class="keep soc-list">${members.map(p => person(p, p.id === w.me ? '<small>自己</small>' : contact(p),
          (p.id === guild.leader ? '盟主' : '成员') + ' · ' + esc(p.job) + ' · ' + fmt(p.power))).join('')}</div>`;
    }

    let rows;
    if (tab === 'friends') {
      rows = others.filter(p => friend(p.id)).map(p =>
        person(p, short('remove', '删除', p.id, false, true) + contact(p)));
    } else if (tab === 'requests') {
      rows = others.filter(p => w.incoming.includes(p.id)).map(p =>
        person(p, short('friendReject', '拒绝', p.id, false, true) + contact(p)));
      rows.push(...others.filter(p => w.outgoing.includes(p.id)).map(p => person(p, '<small>等待回复</small>')));
    } else {
      rows = others.map(p => person(p, contact(p)));
    }
    const hint = { friends: '到玩家列表添加好友，一起挑战首领吧。', requests: '暂无好友申请', players: '还没有其他冒险者加入。' };
    return `<div class="keep soc-list">${rows.join('') || empty(hint[tab])}</div>`;
  }

  function chat() {
    const channel = view.channel || 'world';
    const peer = friend(view.peer) && player(view.peer);
    const unavailable = channel === 'dm' && !peer ? '点击好友旁的「私聊」开始交谈。' :
      channel === 'guild' && !guild ? '加入战盟后即可在这里聊天。' : '';
    const label = channel === 'dm' && peer ? '私聊 · ' + esc(peer.name) : channels[channel] + '频道';
    // 最新消息从底部排起，轮询时无需强制把正在翻记录的人拉回到底部。
    const messages = unavailable ? [] : w.chat.filter(m => m.channel === channel &&
      (channel !== 'dm' || (m.from === w.me && m.to === peer.id) || (m.from === peer.id && m.to === w.me)));
    return `<div class="glass locker soc-chat">
      ${tabs('channel', channels, channel)}
      <div class="keep soc-log" aria-label="聊天记录">${messages.reverse().map(m => `<div class="soc-message ${m.from === w.me ? 'mine' : ''}">
        <small>${nameOf(m.from)}\u3000${new Date(m.at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</small>
        <p>${esc(m.text)}</p></div>`).join('') || empty(unavailable || '还没有消息，说点什么吧。')}</div>
      <div class="row soc-entry"><input id="soc-text" aria-label="${label}" maxlength="120" autocomplete="off"
        placeholder="${label}" enterkeyhint="send" ${unavailable ? 'disabled' : ''}>
        ${short('chat', '发送', '', !!unavailable)}</div>
    </div>`;
  }

  function hall() {
    const tab = view.people ??= w.incoming.length ? 'requests' : 'guild';
    return head('战盟与好友') + `<section class="sheet soc-hall">
      <div class="glass locker">
        ${tabs('people', { guild: '战盟', friends: '好友', requests: '申请 ' + (w.incoming.length || ''), players: '玩家' }, tab)}
        ${directory(tab)}
        <div class="footnote"><span>好友 ${w.friends.length} 人</span>${short('boss', '挑战首领')}</div>
      </div>${chat()}</section>`;
  }

  async function sendChat() {
    const field = document.getElementById('soc-text');
    const text = field.value.trim();
    if (!text) return toast('请输入消息');
    const channel = view.channel || 'world';
    const to = channel === 'dm' ? view.peer : undefined;
    const result = await send({ type: 'chat', channel, text, to });
    const current = document.getElementById('soc-text');
    if (result && current?.value.trim() === text && (view.channel || 'world') === channel && (!to || to === view.peer)) {
      current.value = '';
    }
  }

  function invitations(received) {
    const inParty = w.invites.some(i => i.accepted);
    return received.map(i => {
      const p = player(i.from);
      const runs = me.runs[i.boss];
      const controls = short('reject', i.accepted ? '退出' : '拒绝', i.id, false, true) +
        (i.accepted ? '' : short('accept', '同意', i.id, inParty || !runs || !p.runs[i.boss]));
      return person(p, controls, `${esc(w.bosses[i.boss].name)} · ${i.accepted ? '已入队' : '余 ' + runs + ' 次'}`);
    }).join('') || empty('暂未收到首领邀请');
  }

  function partyList(boss, team, full) {
    const invited = team.map(i => {
      const p = player(i.to);
      return person(p, short('cancelInvite', i.accepted ? '移出' : '撤回', i.id, false, true),
        (i.accepted ? '已加入' : '等待同意') + ' · 余 ' + p.runs[boss.id] + ' 次');
    });
    const allies = others.filter(p => (friend(p.id) || (guild && p.guild === guild.id)) && !team.some(i => i.to === p.id));
    for (const p of allies) {
      const runs = p.runs[boss.id];
      invited.push(person(p, short('invite', p.unlocked<boss.unlock?'未解锁':runs ? '邀请' : '已用完', p.id, !runs || !me.runs[boss.id] || full || p.unlocked<boss.unlock || s.unlocked<boss.unlock),
      (friend(p.id) ? '好友' : '战盟') + ' · ' + fmt(p.power) + ' · 余 ' + runs + ' 次'));
    }
    return invited.join('') || `<div class="soc-empty"><p>可以单人挑战，也可邀请好友和战盟成员。</p>
      ${btn('go', '结识伙伴', 'cta short white', 'guild')}</div>`;
  }

  function boss() {
    const received = w.invites.filter(i => i.to === w.me);
    const inbox = view.inbox ?? !!received.length;
    const helping = received.find(i => i.accepted);
    const active = helping || received[0];
    const b = w.bosses[(inbox && active ? active.boss : view.boss) ?? 0];
    const runs = me.runs[b.id];
    const team = w.invites.filter(i => i.from === w.me && i.boss === b.id);
    const joined = team.filter(i => i.accepted);
    const power = joined.reduce((sum, i) => sum + player(i.to).power, me.power);
    const locked = s.unlocked < b.unlock;
    const action = locked ? '尚未解锁' : !runs ? '今日次数已用完' : joined.length ? '组队挑战' : '单人挑战';
    let hint = '单刷与助战共用次数。';
    if (inbox) hint = w.invites.some(i => i.accepted) ? '先退出当前队伍才能接受其他邀请。' : '同意后由对方发起挑战。';
    else if (helping) hint = '正在助战，退出队伍后可自行挑战。';
    else if (team.length) hint = '邀请最多保留 10 分钟，开战后失效。';
    if(locked) hint = '先解锁'+s.stages[b.unlock].name+'。';
    const controls = inbox ? btn('soc-party', '返回我的队伍', 'cta white', 'team') :
      helping ? btn('soc-party', '查看助战队伍', 'cta', 'inbox') : btn('soc-fight', action, 'cta', b.id, !runs || locked);
    const page=Math.floor(b.id/3)*3;
    return art(bossArt[b.id]) + '<div class="vignette"></div>' + back('首领挑战') + `
      <section class="dragon soc-dragon">
        <span>挑战战力\u3000${fmt(b.power)}</span><h1>${esc(b.name)}</h1>
        <p>今日剩余\u3000<b>${runs>3?runs+' 次':runs+' / 3'}</b> ${btn('purchaseRun','＋','run-plus','boss:'+b.id,locked,'购买次数')}</p>
      </section>
      <div class="soc-bosses">${btn('soc-selectBoss','‹','flip',page-3,page===0,'上一组首领')}
        ${w.bosses.slice(page,page+3).map(x =>
        btn('soc-selectBoss', esc(x.name) + `<small>${s.unlocked<x.unlock?'未解锁':'剩余 '+me.runs[x.id]+' 次'}</small>`, x.id === b.id ? 'on' : '', x.id)).join('')}
        ${btn('soc-selectBoss','›','flip',page+3,page+3>=w.bosses.length,'下一组首领')}</div>
      <section class="glass party soc-party">
        <div class="row"><h2>${inbox ? '助战邀请' : '挑战队伍'}</h2><strong>${inbox ? '全部首领' : (joined.length + 1) + ' / 3 人'}</strong></div>
        <div class="power-row">${inbox ? '我的' : '队伍'}总战力\u3000<b>${fmt(inbox ? me.power : power)}</b></div>
        ${tabs('party', { team: '我的队伍', inbox: '收到邀请 ' + (received.length || '') }, inbox ? 'inbox' : 'team')}
        <div class="keep soc-list">${inbox ? invitations(received) : partyList(b, team, !!helping || joined.length >= 2)}</div>
        <p class="tip">${hint}胜利后每人消耗 1 次，各获一份随机掉落。</p>
        ${controls}
      </section>`;
  }

  async function fight(boss) {
    const team = w.invites.filter(i=>i.from===w.me && i.boss===boss && i.accepted).map(i=>i.id);
    const result = await send({ type: 'fight', boss, team });
    if (!result || ui.page !== 'boss') return;
    if (!result.win) {
      dialog('挑战未通过', `<p>队伍总战力 ${fmt(result.power)}，击败${esc(w.bosses[boss].name)}需要 ${fmt(w.bosses[boss].power)}。</p>
        <p class="explain">本次未扣次数。可以邀请队友再战。</p>`, btn('close', '返回队伍'));
      return;
    }
    const { gold, stone, gem, food, exp } = result.rewards;
    dialog('讨伐成功', `<p class="tip">每人消耗 1 次挑战机会，装备已分别放入背包。</p>
      <div class="prizes soc-drops">${result.drops.map(({ name, item }) =>
        `<div><strong>${esc(name)}</strong>${tile(item, 100)}<b>${esc(item.name)}</b></div>`).join('')}</div>
      <div class="payout">${amount(13, gold)}${amount(15, stone)}<b>宝石 +${gem}</b><b>宠粮 +${food}</b><b>经验 +${exp}</b></div>`,
    btn('close', '返回队伍', 'cta white') + btn('soc-drop', '查看我的掉落', 'cta', result.drops[0].item.id), 'loot-dialog');
  }

  // 玩家展示只使用公开的主角色装备，详情页不接入自己的背包操作。
  function portrait(p, duel = false) {
    const image=wardrobe(p.job, slot=>p.equipment.find(i=>i.slot===slot),duel?'sky':'forest',hue);
    if(!duel)return image;
    return '<div class="versus">'+image+
      btn('soc-profile', `<h2>${esc(p.name)} <small>${esc(p.job)}</small></h2><strong>战力 ${fmt(p.power)} · ${p.wins} 胜</strong>`,
        'duelist', p.id, false, '查看展示装备')+'</div>';
  }

  function summary(i, size = 83) {
    return `<div class="summary">${tile(i, size)}<div><h3>${esc(i.name)} +${i.lv}</h3>
      <p>${quality[i.quality] || esc(i.slot)} · ${esc(i.job || '通用')} · 战力 ${fmt(i.power)}</p></div></div>`;
  }

  function inspect(p) {
    dialog(esc(p.name) + ' · 展示装备', `<div class="row"><b>${esc(p.job)}\u3000Lv.${p.level}</b><strong>总战力 ${fmt(p.power)}</strong></div>
      <div class="soc-gear">${p.equipment.map(i => `<div>${summary(i, 74)}<p class="tip">${esc(i.affix)}</p>
        ${i.add || i.gem ? `<p class="tip">追加 +${i.add} · 宝石 +${i.gem}</p>` : ''}</div>`).join('') || empty('暂未穿戴装备')}</div>`,
    btn('close', '关闭', 'cta white') + (p.id === w.me ? '' : contact(p) + btn('soc-arena', '前往切磋', 'cta', p.id)), 'soc-detail');
  }

  function rank() {
    const p = player(view.rank) || me;
    return portrait(p) + '<div class="silk"></div>' + back('战力榜') + `
      <div class="leaders soc-leaders"><h2>${w.test ? '测试区' : '星辉一区'}</h2>
        <div class="keep soc-list">${w.players.map((x, k) =>
          btn('soc-rank', `<em>${k + 1}</em>${face(x.job, 57)}<span><b>${esc(x.name)}</b><strong>${fmt(x.power)} · ${x === me ? '我' : esc(x.job)}</strong></span>`,
            'leader' + (x === p ? ' chosen' : ''), x.id)).join('')}</div>
        <p class="tip">按账号总战力排名</p>
      </div>
      <aside class="slots">${visibleSlots.map(slot => {
        const item = p.equipment.find(i => i.slot === slot);
        return btn('soc-profile', item ? tile(item, 108) : `<span class="empty-slot">${slot}</span>`, 'slot', p.id, false, '查看展示装备');
      }).join('')}</aside>
      <div class="soc-rank-actions">
        ${btn('soc-arena', '前往竞技场', 'cta', p.id)}
        ${btn('soc-profile', '展示装备', 'cta white', p.id)}
      </div>`;
  }

  function arena() {
    const p = others.find(x => x.id === view.rival) || others[0];
    if (!p) return portrait(me) + '<div class="vignette"></div>' + back('竞技场') +
      `<div class="soc-wait"><h2>等待对手</h2><p>其他冒险者加入后即可切磋。</p>${btn('go', '查看战力榜', 'cta', 'rank')}</div>`;
    return `<div class="duelists">${portrait(me, true)}${portrait(p, true)}</div>
      ${back('竞技场')}<span class="versus-label">VS</span>
      <div class="arena-go">${btn('soc-duel', '开始切磋', 'cta', p.id)}${btn('soc-rivals', '更换对手', 'cta white')}</div>`;
  }

  async function duel(p) {
    const result = await send({ type: 'arena', id: p.id });
    if (!result || ui.page !== 'arena') return;
    dialog(result.win ? '切磋胜利' : '惜败一局', [me, p].map(x =>
      `<div class="stat"><span>${esc(x.name)}</span><b>${fmt(x.power)}</b></div>`).join(''),
    btn('close', '返回竞技场'));
  }

  function market() {
    const tab = view.tab || '交易大厅';
    const sell = tab === '出售装备', own = tab === '我的上架';
    const offers = sell ? s.bag.filter(i => i.owner < 0 && !i.bound).map(item => ({ item })) :
      w.market.filter(x => (x.seller === w.me) === own);
    const action = sell ? 'list' : own ? 'soc-cancel' : 'soc-order';
    const label = sell ? '定价上架' : own ? '撤回' : '购买';
    const hint = sell ? '暂无可交易装备' : own ? '还没有上架装备' : '暂时没有其他玩家在出售装备';
    return head('交易市场') + `<section class="glass shop">
      <div class="row">${tabs('market', { 交易大厅: '交易大厅', 我的上架: '我的上架', 出售装备: '出售装备' }, tab)}
        <p class="tip">穿戴即绑定\u3000·\u3000可用金币或钻石交易</p></div>
      <div class="keep offers">${offers.map(({ item, id, price, currency }) => `<article>
        ${summary(item)}
        <div class="row">${sell ? '<span>未绑定</span>' : amount(currencies[currency], price)}
          ${btn(action, label, 'cta short', sell ? item.id : id)}</div>
        </article>`).join('') || `<div class="soc-empty">${icon(4, 117, true)}<p>${hint}</p>
          ${sell ? btn('go', '打开背包', 'cta white', 'bag') : short('market', '出售装备', '出售装备')}</div>`}</div>
    </section>`;
  }

  function order(id) {
    const offer = w.market.find(o => o.id === id);
    if (!offer) return toast('这件装备已下架');
    const { item, seller, currency, price } = offer;
    const enough = s[currency] >= price;
    dialog('确认购买', summary(item, 100) + `
      <div class="stat"><span>卖家</span><b>${nameOf(seller)}</b></div>
      <div class="stat"><span>附加属性</span><b class="green">${esc(item.affix)}</b></div>
      <div class="stat"><span>追加与镶嵌</span><b>追加 +${item.add} · 宝石 +${item.gem}</b></div>
      <div class="stat"><span>售价</span>${amount(currencies[currency], price)}</div>`,
    cancel() + btn('soc-buy', enough ? '确认购买' : '余额不足', 'cta', id, !enough));
  }

  function page(name) {
    switch (name) {
      case 'guild': return hall();
      case 'market': return market();
      case 'boss': return boss();
      case 'rank': return rank();
      case 'arena': return arena();
      default: return '';
    }
  }

  function handle(action, value) {
    if (!action.startsWith('soc-')) return false;
    const type = action.slice(4);
    const id = Number(value);
    switch (type) {
      case 'people': select({ people: value }); break;
      case 'channel': select({ channel: value }); break;
      case 'dm':
        close();
        Object.assign(view, { peer: id, channel: 'dm', people: 'friends' });
        if (ui.page === 'guild') render();
        else go('guild');
        break;
      case 'chat': sendChat(); break;
      case 'new':
        dialog('创建战盟', '<label class="price">战盟名称<input id="soc-guild-name" maxlength="12" placeholder="2 至 12 个字" autocomplete="off"></label>',
          cancel() + btn('soc-create', '确认创建'));
        break;
      case 'create': {
        const name = document.getElementById('soc-guild-name').value.trim();
        if (name.length < 2) toast('请输入 2 至 12 个字的战盟名称');
        else send({ type: 'guildCreate', name }).then(r => { if (r) close(); });
        break;
      }
      case 'leave':
        dialog('退出战盟', `<p>确定退出「${esc(guild.name)}」吗？</p>` +
          (guild.leader === w.me ? '<p class="warning">盟主将由最早入盟的其他成员接任。最后一人退出时，战盟解散。</p>' : ''),
        cancel() + btn('soc-guildLeave', '确认退出', 'cta', guild.id));
        break;
      case 'remove':
        dialog('删除好友', `<p>确定从好友列表中删除「${nameOf(id)}」吗？</p>`,
          cancel() + btn('soc-friendRemove', '确认删除', 'cta', id));
        break;
      case 'friendAdd': case 'friendAccept': case 'friendRemove': case 'guildLeave': case 'buy':
        send({ type, id }).then(r => { if (r) close(); });
        break;
      case 'friendReject': case 'guildJoin':
      case 'accept': case 'reject': case 'cancelInvite': case 'cancel':
        send({ type, id }); break;
      case 'boss': view.inbox = false; go('boss'); break;
      case 'selectBoss': select({ boss: id, inbox: false }); break;
      case 'party': select({ inbox: value === 'inbox' }); break;
      case 'invite': send({ type, id, boss: view.boss ?? 0 }); break;
      case 'fight': fight(id); break;
      case 'drop': close(); go('bag', value); break;
      case 'profile': inspect(player(id)); break;
      case 'rank': select({ rank: id }); break;
      case 'arena':
        close();
        view.rival = id;
        if (ui.page === 'arena') render();
        else go('arena');
        break;
      case 'rivals':
        dialog('选择对手', others.map(p => person(p, short('arena', '选择', p.id))).join(''), btn('close', '取消', 'cta white'));
        break;
      case 'duel': duel(player(id)); break;
      case 'market': select({ tab: value }); break;
      case 'order': order(id); break;
      default: return false;
    }
    return true;
  }
  return { page, handle };
}
