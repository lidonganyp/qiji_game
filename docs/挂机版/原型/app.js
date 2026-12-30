/* global demo, mountGlow, window, document, innerHeight, innerWidth, clearTimeout, setTimeout, setInterval, clearInterval */
(() => {
  'use strict';

  const $ = sel => document.querySelector(sel);
  const stage = $('#stage'), scene = $('#scene'), popup = $('#popup');
  const fmt = value => Number(value).toLocaleString('en-US');
  const qualities = {orange:'传说', purple:'史诗', blue:'稀有'};
  const ui = {page:'hero', pick:'sword', rank:'me', tab:'交易大厅', filter:'全部', history:[], rival:'star'};
  let unmount, toastTimer, lastFocus, busy = false;
  let light = true;
  const svg = (d, size=28) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="${d}"/></svg>`;
  const chevron = svg('M15.5 3 6.5 12 15.5 21',35);
  const setting = svg('M12 2 21 7v10l-9 5-9-5V7z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',34);
  function fit() {
    const portrait = innerHeight > innerWidth;
    const w = portrait ? innerHeight : innerWidth, h = portrait ? innerWidth : innerHeight;
    const width = Math.min(1560, Math.max(1280, Math.round(720*w/h)));
    const scale = Math.min(w/width,h/720);
    stage.style.width = width+'px';
    stage.style.transform = 'translate(-50%,-50%) rotate('+(portrait?90:0)+'deg) scale('+scale+')';
  }
  fit();
  window.addEventListener('resize',fit);

  function btn(action, label, cls='cta', value='', disabled=false, hint='') {
    return `<button type="button" class="${cls}" data-action="${action}" data-value="${value}" ${disabled?'disabled':''} ${hint?'aria-label="'+hint+'"':''}>${label}</button>`;
  }
  function icon(n, size=60, nav=false) {
    return `<i aria-hidden="true" class="sprite ${nav?'nav-art':''}" style="--sz:${size}px; background-position:${(n%4)*100/3}% ${Math.floor(n/4)*100/(nav?1:3)}%"></i>`;
  }
  const artFor = id => ({star:'archer',wind:'mage',raven:'knight',me:demo.current('武器')?.icon===10?'ember':'knight'})[id];
  const player = id => id==='me' ? {name:'暮刃',id,job:'剑士',power:demo.power(),runs:demo.s.runs} : demo.s.players.find(p=>p.id===id);
  const face = (id,size=70) => `<i class="face face-${artFor(id)}" style="--sz:${size}px"></i>`;
  const find = id => demo.s.bag.find(i=>i.id===id);
  const allGear = () => [...demo.s.bag].sort((a,b)=> Number(b.equipped)-Number(a.equipped) || demo.itemPower(b)-demo.itemPower(a));
  function tile(i, size=92, mark=false) {
    return `<span class="tile ${i.quality}" style="--ts:${size}px">${icon(i.icon,size-6)}<b>+${i.lv}</b>${mark && i.equipped?'<em>穿戴</em>':''}</span>`;
  }
  function amount(n,value) {
    const label={13:'金币',14:'钻石',15:'强化石',16:'绑定钻石'}[n];
    return `<span class="currency ${n===16?'locked':''}" title="${label}" aria-label="${label} ${value}">${icon(n===16?14:n,40)}${fmt(value)}</span>`;
  }
  const wallet = () => `<div class="wallet">${amount(13,demo.s.gold)}${amount(14,demo.s.dia)}${amount(16,demo.s.boundDia)}</div>`;
  const back = (title,action='back') => btn(action,chevron+title,'back','','','返回 · '+title);
  const head = title => `<header>${back(title)}${wallet()}</header>`;
  function toast(msg) {
    const box=$('#toast');
    clearTimeout(toastTimer);
    box.textContent=msg; box.classList.add('on');
    toastTimer=setTimeout(()=>box.classList.remove('on'),1900);
  }
  function dialog(title, content, controls, variant='') {
    $('#toast').classList.remove('on');
    if (!popup.open) lastFocus = document.activeElement;
    popup.className=variant;
    popup.innerHTML=`<div class="glass paper"><div class="modal-top"><h2 id="pop-title">${title}</h2>${btn('close',svg('m5 5 14 14M5 19 19 5'),'close','','','关闭')}</div>${content}<div class="row controls">${controls}</div></div>`;
    popup.setAttribute('aria-labelledby','pop-title');
    scene.inert=true;
    if(!popup.open) popup.show();
    (popup.querySelector('input') || popup.querySelector('.controls button:last-child') || popup.querySelector('.close')).focus({preventScroll:true});
  }
  function close() {
    if(!popup.open)return;
    popup.close(); scene.inert=false;
    if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
  }
  function go(page,pick) {
    if(ui.page!==page) {
      ui.history.push({page:ui.page,pick:ui.pick,tab:ui.tab,filter:ui.filter,rank:ui.rank});
      if(ui.history.length>12)ui.history.shift();
    }
    if(page==='home')ui.history=[];
    ui.page=page;ui.filter='全部';ui.tab='交易大厅';
    ui.pick=pick||'sword';
    if(page==='rank')ui.rank=pick||'me';
    if(page==='arena')ui.rival=pick && pick!=='me'?pick:'star';
    render();
  }
  function goBack() {
    if (popup.open) return close();
    Object.assign(ui,ui.history.pop() || {page:'home'});
    render();
  }
  function art(name, glow=true) {
    return `<div aria-hidden="true" class="wall ${name}"><div class="artboard">${glow?'<canvas data-art="'+name+'" width="1280" height="720"></canvas>':''}</div></div>`;
  }
  const currencyLabel = (money) => money.dia ? amount(14,money.dia) : amount(13,money.gold);
  function heroSlots(id) {
    const slots=['武器','铠甲','翅膀'];
    return '<aside class="slots">'+slots.map((slot,k)=>{
      const item=id==='me'?demo.current(slot):otherGear(id)[k];
      return btn(id==='me'?(item?'detail':'go'):'inspect', item?tile(item,108):'<span class="empty-slot">'+slot+'</span>', 'slot', id==='me'?(item?.id||'bag'):id,false,item?item.name+' +'+item.lv:'选择'+slot);
    }).join('')+'</aside>';
  }
  function hero() {
    return art(artFor('me'))+`
      <div class="silk"></div>${back('角色','home')}
      <div class="hero-name"><h1>暮刃</h1><p>剑士 <span>Lv.68</span></p>
       <div class="line"></div><strong>总战力\u3000${fmt(demo.power())}</strong></div>
      ${heroSlots('me')}
      <div class="hero-bottom">${btn('go','更换装备','cta','bag')}${btn('go','前往挂机','cta white','home')}</div>
      ${btn('clean',svg('M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6'),'circle pure','','','欣赏立绘')}
    `;
  }

  function home() {
    const s=demo.s;
    const links=[['hero','角色',0],['bag','背包',1],['forge','强化',2],['guild','战盟',3],['market','市场',4],['rank','战力榜',5],['arena','竞技场',6]];
    return art('duel')+`<div class="vignette"></div>
      ${btn('go',face('me',88)+'<span><b>暮刃 <small>Lv.68</small></b><strong>总战力 '+fmt(demo.power())+'</strong></span>','profile','hero')}
      <div class="map"><div class="caps">第  1  章\u3000·\u300008</div><h2>暮 松 林</h2></div>
      <div class="home-right">${wallet()}${btn('options',setting,'circle','','','体验设置')}</div>
      <div class="wolf">赤晶狼王<div class="hp"><i id="bar"></i></div></div>
      <div class="clash" id="number"></div>
      <div class="field-log"><p><i class="led ${s.claimed?'live':''}"></i>${s.claimed?'自动战斗中':'挂机暂停\u3000·\u3000等待领取'}</p>
      <span id="report">${s.claimed?'霜星斩\u3000·\u3000蓄力中':'离线收益已达到 12 小时上限'}</span></div>
      ${btn('offline',icon(7,88,true)+'<strong>'+(s.claimed?'离线记录':'离线收益')+'</strong>','reward '+(!s.claimed?'unread':''))}
      ${btn('go','挑战首领 <span>›</span>','cta boss-button','boss')}
      <nav class="dock">${links.map(([key,name,n])=>btn('go',icon(n,72,true)+'<span>'+name+'</span>','dock-link',key)).join('')}</nav>`;
  }
  function offline() {
    const s=demo.s;
    dialog('离线战利品',`
      <div class="offline-stats">
       <div><small>实际离线</small><strong>16 小时</strong></div>
       <div><small>有效挂机</small><strong>12 小时</strong></div>
       <div><small>挂机状态</small><strong>${s.claimed?'已恢复':'已暂停'}</strong></div>
      </div>
      <p class="tip">${s.claimed?'本次奖励已入账，下次离线重新计时。':'已达 12 小时上限，领取后恢复挂机。稍后领取会保留这批战利品。'}</p>
      <div class="prizes">${s.offline.map(i=>'<div>'+tile(i,104)+'<b>'+i.name+'</b></div>').join('')}</div>
      <div class="payout">${amount(13,86400)}${amount(15,12)}<strong>经验 +124,800</strong></div>`,
      s.claimed?btn('go','查看背包','cta','bag'):btn('close','稍后领取','cta white')+btn('claim','全部领取'),'loot-dialog');
  }
  const previewClass = i => ({8:'弓箭手',9:'魔法师'})[i.icon];
  function summary(item) {
    const current=demo.current(item.slot);
    const delta=demo.itemPower(item)-demo.itemPower(current);
    return `<div class="summary">${tile(item,99)}<div><h3>${item.name} +${item.lv}</h3>
       <p>${qualities[item.quality]} · ${item.slot}\u3000${item.equipped?'已穿戴':(item.bound?'已绑定':'可交易')}</p></div></div>
       <div class="stat"><span>装备战力</span><b>${fmt(demo.itemPower(item))}</b></div>
       <div class="stat"><span>附加属性</span><b class="green">${item.affix}</b></div>
       ${item.equipped?'<div class="stat"><span>绑定状态</span><b>永久绑定</b></div>':
       previewClass(item)?'<div class="compare">'+previewClass(item)+'武器<br>可留给后续角色，或上架交易。</div>':
       '<div class="compare"><div>当前穿戴\u3000'+(current?current.name+' +'+current.lv:'无')+'</div>换装后总战力\u3000<b class="'+(delta<0?'red':'green')+'">'+(delta>=0?'+':'')+fmt(delta)+'</b></div>'}`;
  }
  function equipmentActions(i) {
    if(previewClass(i) && !i.equipped) return '<div class="two">'+btn('goForge','强化','cta white',i.id)+btn('previewJob','查看'+previewClass(i),'cta',i.icon===8?'star':'wind')+'</div>';
    return `<div class="two">${btn('goForge','强化','cta white',i.id)}${btn(i.equipped?'unequip':'wear',i.equipped?'卸下':'穿戴','cta',i.id)}</div>`;
  }
  function bag() {
    const list=allGear().filter(i=>ui.filter==='全部' || (ui.filter==='已穿戴'?i.equipped:ui.filter==='可交易'?!i.bound:!i.equipped));
    const i=list.find(x=>x.id===ui.pick)||list[0];
    if(i)ui.pick=i.id;
    return head('背包')+`<section class="sheet">
      <div class="glass locker"><div class="tabs">${['全部','已穿戴','未穿戴','可交易'].map(f=>btn('filter',f,ui.filter===f?'on':'',f)).join('')}</div>
        <div class="grid">${list.map(x=>btn('choose',tile(x,101,true),'gridbtn '+(x===i?'selected':''),x.id,false,x.name+' +'+x.lv)).join('')||'<p class="empty">暂无该类装备</p>'}</div>
        <div class="footnote"><span>背包  ${demo.s.bag.length} 件</span><b>总战力\u3000${fmt(demo.power())}</b></div>
      </div>
      <div class="glass inspect">${i?summary(i)+`<div class="fill"></div>
        ${i.equipped?'<p class="tip">已穿戴的装备卸下后仍然绑定。</p>':'<div class="row sale">'+btn('sell','系统回收','text-btn',i.id)+btn('list',i.bound?'已绑定':'上架市场','text-btn',i.id,i.bound)+'</div>'}
        ${equipmentActions(i)}`:'<p class="empty">选择左侧装备查看属性</p>'}</div>
      </section>`;
  }
  function forge() {
    const gear=allGear();
    const i=find(ui.pick)||gear[0];
    if(!i) return head('强化')+'<div class="absolute-center">'+btn('go','前往市场','cta','market')+'</div>';
    ui.pick=i.id;
    const cost=demo.nextCost(i),max=i.lv>=15;
    return head('强化')+`<section class="forge-body">
      <div class="forge-stage"><div class="seal"><div class="orbit"></div><div class="orbit second"></div>${icon(i.icon,245)}</div>
      <h2>${i.name} <b>+${i.lv}</b></h2>
      <div class="strip">${gear.map(x=>btn('choose',tile(x,78),'gridbtn '+(x===i?'selected':''),x.id,false,x.name+' +'+x.lv)).join('')}</div></div>
      <div class="glass upgrade"><h2>星辉锻造</h2><div class="line"></div>
      <div class="stat"><span>强化等级</span><b>+${i.lv}\u3000→\u3000+${Math.min(i.lv+1,15)}</b></div>
      <div class="stat"><span>装备战力</span><b>${fmt(demo.itemPower(i))}\u3000→\u3000<span class="green">${fmt(demo.preview(i))}</span></b></div>
      <div class="stat"><span>强化石</span><b>${amount(15,demo.s.stone)} / ${cost.stone}</b></div>
      <div class="stat"><span>消耗金币</span>${amount(13,cost.gold)}</div>
      <div class="fill"></div><p class="tip">${max?'已达本次演示上限。':'本次演示必定成功，正式概率与降级规则待定。'}</p>
      ${btn('upgrade',max?'已满级':'强化至 +'+(i.lv+1),'cta',i.id,max)}
      </div></section>`;
  }

  function market() {
    const s=demo.s, buy=ui.tab==='交易大厅', own=ui.tab==='我的上架';
    const list=buy?s.market:own?s.own:s.bag.filter(i=>!i.bound);
    const tabs=['交易大厅','我的上架','出售装备'];
    return head('交易市场')+`<section class="glass shop">
      <div class="row"><div class="tabs">${tabs.map(t=>btn('tab',t,ui.tab===t?'on':'',t)).join('')}</div>
      <p class="tip">穿戴即绑定\u3000·\u3000仅展示钻石交易</p></div>
      <div class="offers">${list.map(i=>`<article>
        <div class="summary">${tile(i,87)}<div><h3>${i.name} +${i.lv}</h3><p>${qualities[i.quality]} · ${i.affix}</p></div></div>
        <div class="row">${i.price?amount(14,i.price):'<span>未绑定</span>'}
        ${btn(buy?'order':own?'cancel':'list',buy?'购买':own?'下架':'定价上架','cta short',i.id)}</div></article>`).join('')||'<p class="empty">'+(buy?'本批商品已售完':own?'暂无上架中的装备':'暂无可交易的装备')+'</p>'}</div>
      </section>`;
  }
  function allies() {
    const s=demo.s;
    return s.players.map(p=>{
      const joined=s.team.includes(p.id);
      const label=!p.runs?'已用完':joined?'移出':'邀请';
      return `<div class="ally">${face(p.id,66)}<div class="grow"><b>${p.name} <small>${p.kind} · ${p.job}</small></b><p>战力 ${fmt(p.power)}\u3000剩 ${p.runs} 次</p></div>
        ${btn(joined?'leave':'invite',label,'cta short '+(joined?'white':''),p.id,!p.runs||!s.runs,p.name+' · '+label)}</div>`;
    }).join('');
  }
  function boss() {
    const s=demo.s, power=s.team.reduce((sum,id)=>sum+player(id).power,demo.power());
    return art('boss')+`<div class="vignette"></div>${back('首领挑战')}
      <section class="dragon"><span>霜落圣殿\u3000/\u3000领主</span><h1>寒霜古龙</h1><p>我的剩余次数\u3000<b>${s.runs} / 3</b></p></section>
      <section class="glass party"><div class="row"><h2>挑战队伍</h2><strong>${s.team.length+1} / 3 人</strong></div>
      <div class="power-row">队伍总战力\u3000<b>${fmt(power)}</b></div>
      ${allies()}
      <div class="fill"></div><p class="tip">单挑与助战共用次数。每位参战者消耗 1 次，各自独立掉落装备。</p>
      ${btn('fight',s.runs?(s.team.length?'组队挑战':'单人挑战'):'今日次数已用完','cta','',!s.runs)}</section>`;
  }
  function otherGear(id) {
    const bow=id==='star';
    return [
      {icon:bow?8:9,name:bow?'翠羽长弓':'暮光法杖',lv:12,quality:'orange'},
      {icon:bow?1:11,name:bow?'碧空灵铠':'星月法衣',lv:10,quality:'purple'},
      {icon:2,name:bow?'翡翠之翼':'幻星之翼',lv:11,quality:'orange'}
    ];
  }
  function rank() {
    const chosen=player(ui.rank);
    const players=['me','star','wind'].map(player).sort((a,b)=>b.power-a.power);
    return art(artFor(ui.rank))+`<div class="silk"></div>${back('战力榜')}
      <div class="leaders"><h2>星辉一区</h2>
        ${players.map((p,i)=>btn('visit',`<em>${i+1}</em>${face(p.id,63)}<span><b>${p.name} <small>${p.id==='me'?'我':p.job}</small></b><strong>${fmt(p.power)}</strong></span>`,'leader '+(p===chosen||p.id===chosen.id?'chosen':''),p.id)).join('')}
        <p class="tip">按账号总战力排名</p></div>
        ${heroSlots(ui.rank)}
        <div class="hero-bottom">${btn('go','前往竞技场','cta','arena')}</div>
        ${btn('clean',svg('M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6'),'circle pure','','','欣赏立绘')}`;
  }
  function arena() {
    return `<div class="duelists">${['me',ui.rival].map(id=>{
      const p=player(id);
      return `<div class="versus ${artFor(id)}"><div class="artboard"><canvas data-art="${artFor(id)}"></canvas></div>
        <div class="duelist"><h2>${p.name}\u3000<small>${p.job}</small></h2><strong>总战力\u3000${fmt(p.power)}</strong></div></div>`;
    }).join('')}</div>
      ${back('竞技场')}<span class="versus-label">VS</span>
      <div class="arena-go">${btn('duel','开始切磋')}${btn('switch','更换对手','cta white')}</div>`;
  }
  let battleTimer;
  function battle() {
    let hp=100;
    battleTimer=setInterval(()=>{
      if (document.hidden || popup.open) return;
      const hit = Math.round(9000+Math.random()*9800);
      const node=$('#number');
      hp=hp<=0?100:Math.max(0,hp-21);
      node.textContent=hp===100?'':'−'+fmt(hit);
      node.classList.remove('burst'); void node.offsetWidth; node.classList.add('burst');
      $('#bar').style.width=hp+'%';
      $('#report').textContent=hp===0?'赤晶狼王已击败':hp===100?'下一波怪物出现':'霜星斩\u3000·\u3000造成 '+fmt(hit)+' 伤害';
    },1800);
  }
  function render() {
    close(); clearInterval(battleTimer); unmount?.();
    const top=$('.grid')?.scrollTop, left=$('.strip')?.scrollLeft;
    $('#toast').classList.remove('on');
    const pages={hero,home,bag,forge,boss,market,rank,arena};
    scene.className=ui.page;
    scene.innerHTML=pages[ui.page]();
    if($('.grid') && top) $('.grid').scrollTop=top;
    if($('.strip') && left) $('.strip').scrollLeft=left;
    const chosen=$('.selected');
    if(chosen) {
      const list=chosen.parentElement;
      const y=chosen.offsetTop-list.offsetTop, x=chosen.offsetLeft-list.offsetLeft;
      if(y < list.scrollTop || y+chosen.offsetHeight > list.scrollTop+list.clientHeight)
        list.scrollTop=y+(chosen.offsetHeight-list.clientHeight)/2;
      if(x < list.scrollLeft || x+chosen.offsetWidth > list.scrollLeft+list.clientWidth)
        list.scrollLeft=x+(chosen.offsetWidth-list.clientWidth)/2;
    }
    const levels=['武器','铠甲','翅膀'].map(slot=>demo.current(slot)?.lv || 0);
    const fx=light && (ui.page!=='home'||demo.s.claimed) ?
      Array.from(scene.querySelectorAll('canvas'),c=>mountGlow(c,c.dataset.art,levels)):[];
    unmount=()=>fx.forEach(f=>f());
    if(ui.page==='home' && demo.s.claimed)battle();
  }
  function displayGear(i) {
    dialog('装备详情',summary(i),equipmentActions(i));
  }
  const safeButton=()=>btn('close','取消','cta white');
  function apply(action,id) {
    const result=demo.act(action,id);
    if(!result.ok){ toast(result.msg);return; }
    if(action==='equip'||action==='unequip')ui.filter='全部';
    if(action==='list' && ui.page==='market') ui.tab='我的上架';
    if(action==='claim')go('bag',result.items[0].id);
    else if(action==='buy')go('bag',id);
    else if(action==='equip' && result.item.slot==='武器')go('hero');
    else render();
    if(action==='fight') {
      dialog('讨伐成功',`<p class="tip">每人消耗 1 次挑战机会，战利品分别发放。</p>
        <div class="prizes">${result.drops.map(({name,item})=>`<div><strong>${name}</strong>${tile(item,110)}<b>${item.name}</b></div>`).join('')}</div>`,
        btn('close','返回队伍','cta white')+btn('drop','查看我的掉落','cta',result.drops[0].item.id),'loot-dialog');
      return;
    }
    if(action==='upgrade') $('.seal').classList.add('forged');
    toast(result.msg);
  }
  function settings() {
    dialog('体验设置','<p class="explain">横屏交互原型 · 本地模拟<br>邀请、交易和战斗均使用示例数据。重置只会清除本原型的进度。</p>',
      btn('reset','重置进度','cta white')+btn('lights',light?'关闭动态光效':'开启动画光效'));
  }
  function handle(action,v) {
    const i=find(v);
    switch(action) {
      case 'close':return close();
      case 'back':return goBack();
      case 'home':return go('home');
      case 'go':
        if(v==='guild')return dialog('星辉战盟',`<p class="tip">我的好友与战盟成员\u3000·\u3000寒霜古龙剩余次数</p>${allies()}`,btn('go','前往首领','cta','boss'));
        return go(v,v==='arena'?ui.rank:undefined);
      case 'clean':return scene.classList.toggle('clean');
      case 'offline':return offline();
      case 'claim':return apply('claim');
      case 'options':return settings();
      case 'lights':light=!light;render();return toast(light?'动态光效已开启':'动态光效已关闭');
      case 'reset':return dialog('重置体验进度','<p class="explain">背包、交易、离线奖励和挑战次数都将恢复初始状态。</p>',safeButton()+btn('restart','确认重置'));
      case 'restart':demo.reset(); ui.history=[];ui.rank='me';go('home');go('hero');return toast('已恢复初始进度');
      case 'goForge':return go('forge',v);
      case 'previewJob':return go('rank',v);
      case 'filter':ui.filter=v;return render();
      case 'tab':ui.tab=v;return render();
      case 'visit':ui.rank=v;return render();
      case 'choose':ui.pick=v;return render();
      case 'detail':return displayGear(i);
      case 'wear':
        if(i.bound)return apply('equip',v);
        return dialog('首次穿戴',summary(i)+'<p class="warning">穿戴后永久绑定，卸下也无法上架交易。</p>',safeButton()+btn('equip','确认穿戴','cta',v));
      case 'sell':return dialog('系统回收',`<div class="summary">${tile(i,90)}<h3>${i.name} +${i.lv}</h3></div><p class="warning">回收后无法找回。可获得 ${currencyLabel(demo.recycle(i))}</p>`,safeButton()+btn('recycle','确认回收','cta',v));
      case 'recycle':return apply('sell',v);
      case 'list':return dialog('上架装备',`<div class="summary">${tile(i,86)}<h3>${i.name} +${i.lv}</h3></div><label class="price">售价（钻石）<input type="text" maxlength="6" inputmode="numeric" autocomplete="off" value="260"></label>`,safeButton()+btn('publish','确认上架','cta',v));
      case 'publish':{
        const price=$('.price input').value.trim();
        if(!/^[1-9]\d{0,5}$/.test(price))return toast('请输入 1 至 999999 之间的整数');
        return apply('list',{id:v,price});
      }
      case 'order':{
        const target=demo.s.market.find(x=>x.id===v);
        return dialog('确认购买',summary(target),safeButton()+btn('buy',amount(14,target.price)+' 购买','cta',v));
      }
      case 'fight':return apply('fight');
      case 'drop':return go('bag',v);
      case 'invite':case 'leave':
        if(ui.page!=='boss')go('boss');
        return apply(action,v);
      case 'upgrade':case 'equip':case 'unequip':case 'cancel':case 'buy':return apply(action,v);
      case 'inspect':return dialog(player(v).name+' · 展示装备',`<div class="prizes">${otherGear(v).map(g=>'<div>'+tile(g,98)+'<b>'+g.name+'</b></div>').join('')}</div>`,btn('close','返回榜单'),'loot-dialog');
      case 'switch':ui.rival=ui.rival==='star'?'wind':'star';return render();
      case 'duel': {
        const enemy=player(ui.rival);
        const winner=demo.power()>=enemy.power?'暮刃':enemy.name;
        return dialog(winner+' 胜出',`<p class="explain">暮刃\u3000${fmt(demo.power())}\u3000对阵\u3000${enemy.name}\u3000${fmt(enemy.power)}</p><p class="tip">本次按总战力模拟切磋，不扣次数。</p>`,btn('close','返回竞技场'));
      }
    }
  }
  stage.addEventListener('click',e=>{
    if(e.target===popup)return close();
    const b=e.target.closest('button[data-action]');
    if(!b || b.disabled || busy)return;
    busy=true;
    try {handle(b.dataset.action,b.dataset.value);} finally {busy=false;}
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      e.preventDefault();
      if(scene.classList.contains('clean'))scene.classList.remove('clean');else goBack();
    }
    if(e.key==='Enter' && e.target.matches('.price input'))popup.querySelector('[data-action=publish]').click();
  });
  render();

})();
