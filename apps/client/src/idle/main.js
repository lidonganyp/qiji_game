import './base.css';
import { wardrobe, visibleSlots } from './wardrobe.js';
import { allies } from './allies.js';
import { catalogItem } from '../../../../packages/shared/src/idleCatalog.js';
import { catalogPanel, catalogAction, gearIcon, resourcePanel, prizeText } from './collection.js';
import { mountGlow } from './fx.js';
import { social } from './social.js';
import './play.css';
import { sound, soundOn, switchSound } from './sound.js';
import { boostPanel } from './boost.js';

const ui = {page:'login', job:'剑士', auth:'游客', history:[], filter:'全部', pick:'', slot:'', mode:'强化'};
const jobs = ['剑士','弓箭手','魔法师'];
const features = ['武器','铠甲','翅膀'];
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key = 'qiji:idle:auth';
let s, world, session, busy=false, unmount, toastTimer, lastFocus, battleTimer, connected=true;
let light = localStorage.getItem('qiji:idle:fx')!=='off';
const main=()=>s.heroes[s.main];
const current=slot=>s.bag.find(i=>i.slot===slot && i.owner===s.main);
const find=id=>s.bag.find(i=>i.id===id);
const me=()=>world.players.find(p=>p.id===world.me);
const artFor=(job,weapon)=>job==='魔法师'?'mage':job==='弓箭手'?'archer':weapon===10?'ember':'knight';
const face=(job,size=70)=>`<i class="face face-${artFor(job)}" style="--sz:${size}px"></i>`;
const allGear=()=>[...s.bag].sort((a,b)=>Number(b.owner===s.main)-Number(a.owner===s.main)||b.power-a.power);

  const $ = sel => document.querySelector(sel);
  const stage = $('#stage'), scene = $('#scene'), popup = $('#popup');
  const fmt = value => Number(value).toLocaleString('en-US');
  const qualities = {orange:'传说', purple:'史诗', blue:'稀有'};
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
    return `<button type="button" class="${cls}" data-action="${action}" data-value="${esc(value)}" ${disabled?'disabled':''} ${hint?'aria-label="'+hint+'"':''}>${label}</button>`;
  }
  function icon(n, size=60, nav=false) {
    return `<i aria-hidden="true" class="sprite ${nav?'nav-art':''}" style="--sz:${size}px; background-position:${(n%4)*100/3}% ${Math.floor(n/4)*100/(nav?1:3)}%"></i>`;
  }
  const itemIcon=(i,size)=>i.catalogId?gearIcon(i,size):icon(i.icon,size);
  const hue=i=>catalogItem(i?.catalogId)?.hue??null;
  function tile(i, size=92, mark=false) {
    const effects=i.lv>=11?' radiant':i.lv>=4?' tempered':'';
    const added=i.add>0?'<span class="addition">追'+i.add+'</span>':'';
    return `<span class="tile ${i.quality}${effects}" style="--ts:${size}px;--rank:${i.lv};--plus:${i.add};--tint:${hue(i)??206}">${itemIcon(i,size-6)}<b>+${i.lv}</b>${added}${mark && i.delta>0?'<span class="stronger" title="穿戴后战力提升">↑</span>':''}${mark && i.owner>=0?'<em>穿戴</em>':''}</span>`;
  }
  function amount(n,value) {
    const label={13:'金币',14:'钻石',15:'强化石',16:'绑定钻石'}[n];
    return `<span class="currency ${n===16?'locked':''}" title="${label}" aria-label="${label} ${value}">${icon(n===16?14:n,40)}${fmt(value)}</span>`;
  }
  const wallet = () => `<div class="wallet">${amount(13,s.gold)}${amount(14,s.dia)}${amount(16,s.boundDia)}</div>`;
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
  function art(name, glow=true) {
    return `<div aria-hidden="true" class="wall ${name}"><div class="artboard">${glow?'<canvas data-art="'+name+'" width="1280" height="720"></canvas>':''}</div></div>`;
  }
  const currencyLabel = (money) => money.dia ? amount(14,money.dia) : amount(13,money.gold);

  const extra=(n,size=54,sheet='extras')=>`<i class="sprite art-grid ${sheet}" style="--sz:${size}px;--x:${n%3*50}%;--y:${Math.floor(n/3)*50}%"></i>`;
  const supplyIcon=n=>`<i aria-hidden="true" class="supply-icon" style="background-position:${n%3*50}% ${Math.floor(n/3)*100}%"></i>`;
  const cancel=()=>btn('close','取消','cta white');
  const tabs=(values,chosen,action)=>`<div class="tabs">${values.map(t=>btn(action,t,t===chosen?'on':'',t)).join('')}</div>`;
  const stat=(label,value)=>`<div class="stat"><span>${label}</span><b>${value}</b></div>`;
  const socials=()=>social({s,hue,world,ui,btn,face,fmt,art,tile,amount,back,head,icon,esc,dialog,close,toast,go,render,send});

  function scopeFor(page) {
    if(page==='market'||page==='guild')return page;
    return ['rank','boss','arena','dungeon'].includes(page)?'social':'field';
  }
  function needsWorld(page) {
    const scope=scopeFor(page);
    return scope!=='field' && world?.scope &&
      (scope!==world.scope || (syncing && scopeFor(ui.page)!==scope));
  }
  async function loadWorld(page, show) {
    if(busy)return;
    busy=true;
    try {
      if(syncing)await syncing;
      if(!s)return;
      await update({type:'sync'}, scopeFor(page));
      online();
      show();
    } catch(err) { showFailure(err); }
    finally { busy=false; }
  }
  function go(page,pick=''){
    if(needsWorld(page))return loadWorld(page,()=>go(page,pick));
    close();
    $('#toast').classList.remove('on');
    if(page==='maps')ui.chapter=Math.floor(s.map/9);
    if(page==='catalog'){
      const item=catalogItem(find(pick)?.catalogId);
      ui.region=item?.region??Math.floor(s.map/3);
      ui.tier=item?.tier??0;ui.entry=item?.icon??0;
    }
    if(page==='home')ui.history=[];
    else if(page!==ui.page && ui.page!=='login')ui.history.push({page:ui.page,pick:ui.pick,filter:ui.filter,slot:ui.slot});
    Object.assign(ui,{page,pick,filter:'全部',slot:''});
    if(page==='boss')sound('boss');
    render();
  }
  function backPage(){
    if(busy)return;
    if(popup.open)return close();
    if(scene.classList.contains('clean'))return scene.classList.remove('clean');
    if(ui.page==='login'||ui.page==='home')return;
    const page=ui.history.at(-1)?.page||'home';
    const resume=()=>{ Object.assign(ui,ui.history.pop()||{page:'home'});render(); };
    if(needsWorld(page))return loadWorld(page,resume);
    return resume();
  }

  function login(){
    const register=ui.auth==='注册', guest=ui.auth==='游客';
    const portrait=ui.job==='弓箭手'?'<div class="wall forest"><div class="ranger-portrait"></div></div>':art(artFor(ui.job));
    return portrait+`<div class="silk"></div>
      <div class="create"><h1>奇记</h1><p class="subtitle">星 辉 之 境</p>
        <div class="line"></div><h2>${ui.job}</h2>
        <p>${['近战 · 霜星斩','远程 · 逐风箭','魔法 · 星陨术'][jobs.indexOf(ui.job)]}</p>
        <div class="joblist">${jobs.map(job=>btn('job',face(job,76)+job,job===ui.job?'chosen':'',job)).join('')}</div>
      </div>
      <div class="glass entry">
       ${session?`<h2>欢迎，${esc(session.displayName)}</h2><p class="tip">选择职业，开启星辉之旅</p>`:`
        ${tabs(['游客','登录','注册'],ui.auth,'auth')}
        <label>${guest?'角色名':'账号'}<input id="account" maxlength="16" autocomplete="${guest?'off':'username'}" placeholder="${guest?'可选，最多 16 字':'3 至 16 字'}" value="${esc(ui.account)}"></label>
        ${guest?'':`<label>密码<input id="pass" type="password" maxlength="64" autocomplete="${register?'new-password':'current-password'}" placeholder="至少 6 位"></label>`}
        <p class="tip">${guest?'游客凭证有效 30 天，过期或清除后无法找回。长期游玩请先注册。':register?'创建后可在其他设备登录。':'登录已有角色会保留原职业。'}</p>`}
       ${btn('enter',session||guest?'以'+ui.job+'启程':register?'注册并启程':'进入游戏')}
       ${session?btn('logout','切换账号','text-btn'):''}
      </div>`;
  }
  function hero(){
    const h=main();
    return wardrobe(h.job,current,mapArt(),hue)+`
      <div class="silk"></div>${back('角色')}
      <section class="hero-name"><h1>${esc(me().name)}</h1>
      <p>${h.job} <span>Lv.${h.lv}</span></p><div class="line"></div>
      <strong>总战力 ${fmt(s.power)}</strong>
      <p class="personal">角色战力 ${fmt(h.power)}</p>
      ${btn('roster','我的阵容 '+s.heroes.length+'/3','cta white short')}</section>
      <aside class="slots">${visibleSlots.map(slot=>{
        const i=current(slot);
        return btn(i?'detail':'slot',i?tile(i,100):'<span class="empty-slot">＋ '+({铠甲:'衣服',护手:'手套',战靴:'鞋子'}[slot]||slot)+'</span>','slot',i?.id||slot,false,i?i.name+' +'+i.lv:'选择'+slot);
      }).join('')}</aside>
      <div class="hero-bottom">${btn('go','更换装备','cta','bag')}${btn('go','前往挂机','cta white','home')}</div>
      ${btn('clean',svg('M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6'),'circle pure','',false,'欣赏立绘')}`;
  }
  function roster(){
    const next=s.unlockAt[s.heroes.length];
    const rows=s.heroes.map((h,i)=>`<div class="ally">${face(h.job,63)}<div class="grow"><b>${i+1} · ${h.job} Lv.${h.lv}</b><p>战力 ${fmt(h.power)} · 经验 ${h.exp}/${h.next}</p></div>${btn('main',i===s.main?'已展示':'设为主角','cta short',i,i===s.main)}</div>`).join('');
    const reserve=s.reserve?'<div class="ally"><b>候补 · '+s.reserve.job+' Lv.'+s.reserve.lv+'</b>'+btn('reserveMenu','调整阵容','cta short white','',!!s.pending)+'</div>':'';
    dialog('我的阵容',rows+reserve+`<p class="tip">出战角色和宠物的战力都会计入战斗。累计击杀 ${s.kills} 只。</p>`,next?btn('recruitMenu',s.kills>=next?'招募新角色':'击杀 '+next+' 只后招募','cta','',s.kills<next):btn('close','阵容已满'),'roster-dialog');
  }
  const mapArt=(region=Math.floor(s.map/3))=>['forest','ice','lava','grove','crypt','reef','dunes','sky','citadel','harbor','geode','lantern','marsh','nocturne','cosmos'][region];
  const monster=(index,size)=>extra(index%9,size,'monsters'+(index<9?'':' pack'+Math.floor(index/9))+' mob'+index);
  const skill=()=>current('武器')?['霜星斩','逐风箭','星陨术'][jobs.indexOf(main().job)]:'徒手攻击';
  function battleGear(unit){
    const [weapon,armor,wings]=features.map(current);
    const slots=[weapon,armor,wings];
    // 同一账号在其他设备换装或强化时，也按最新的装备重新挂载战斗层。
    const version=slots.map(i=>i?[i.icon,i.lv,i.add,i.catalogId].join('.'):'-').join('/');
    const sparks=slots.map((gear,slot)=>{
      if(!gear?.add)return '';
      return Array.from({length:gear.add},(_,j)=>
        `<i class="enchant slot-${slot}" style="--angle:${360*j/gear.add}deg;--orbit:${27+3*gear.add}px"></i>`).join('');
    }).join('');
    const effect=lv=>lv>=11?'radiant':lv>=4?'tempered':'';
    const wing=wings?`<div class="plumes ${effect(wings.lv)}">${extra(6+unit,360)}</div>`:'';
    const glow=weapon?.lv>=4?'<i class="weapon-light"></i>':'';
    const blade=unit===0 && weapon?.lv>=4?`<i class="field-blade" style="--energy:${hue(weapon)??194};--intensity:${Math.min(1,(weapon.lv+weapon.add)/15)}"></i>`:'';
    const pose=weapon?'party-sheet':'empty-sheet';
    const fighter=`<div class="fighter job-${unit} ${effect(weapon?.lv)} ${weapon?.icon===10?'ember-blade':''}">${wing}${extra(unit*3,398,pose)}${blade}${glow}${sparks}</div>`;
    return {version,fighter,bolt:effect(weapon?.lv)};
  }
  const alertCount=()=>world.invites.filter(i=>i.to===world.me&&!i.accepted).length;
  function home(){
    const h=main(), unit=jobs.indexOf(h.job);
    const gear=battleGear(unit);
    const party=s.heroes.map(h=>h.job+h.power).join('.')+s.bag.filter(x=>x.owner>=0&&x.owner!==s.main)
      .map(x=>[x.owner,x.slot,x.icon,x.lv].join('.')).join('/');
    const links=[['hero','角色',0],['bag','背包',1],['forge','强化',2],['pet','宠物',-1],['guild','社交',3],['store','商店',-2],['market','市场',4],['rank','战力榜',5],['arena','竞技场',6]];
    return art(mapArt(),false)+`
      <div class="battlefield ${s.pending?'paused':''} ${light?'':'dim'}" data-stage="${party}-${s.map}-${s.main}-${s.pet}-${gear.version}-${!!s.pending}-${light}">
      ${allies(s)}${gear.fighter}
      <div class="pet-float">${extra(s.pet,126)}</div>
      <div class="foe">${monster(s.map,334)}</div>
      <div class="bolt job-${unit} ${gear.bolt}"></div><div class="spark"></div></div>
      <div class="vignette"></div>
      ${btn('go',face(h.job,82)+`<span><b>${esc(me().name)} <small>Lv.${h.lv}</small></b><strong>总战力 ${fmt(s.power)}</strong></span>`,'profile','hero')}
      ${btn('go',`<span class="caps">第 ${Math.floor(s.map/3)+1} 章 · ${s.stage.no} 关</span><h2>${s.stage.name} ⌄</h2><small>${s.progress>=s.stage.goal?'已通关 · 切换地图':s.progress+' / '+s.stage.goal+' · 切换地图'}</small>`,'map','maps')}
      <div class="home-right">${wallet()}${btn('options',setting,'circle','',false,'设置')}</div>
      ${s.heroes.length>1?btn('roster',s.heroes.map((h,i)=>i===s.main?'':face(h.job,54)).join('')+'<small>阵容 '+s.heroes.length+'/3</small>','support') : ''}
      <div class="wolf">${s.stage.monster}<div class="hp"><i id="bar"></i></div></div>
      <div class="clash" id="number"></div>
      <div class="field-log"><p><i class="led ${s.pending?'':'live'}"></i>${s.pending?'挂机暂停 · 等待领取':skill()+' · 自动战斗中'}</p>
      <span id="report">${s.pending?'战利品已为你保留':`击杀 ${s.kills} · ${s.killsPerMin} 只/分钟`}</span></div>
      ${btn('offline',icon(7,88,true)+`<strong>${s.pending?'领取收益':'挂机收益'}</strong>`,'reward '+(s.pending?'unread':''))}
      ${btn('boosts',s.boost?`<b>${s.boost.multiplier} 倍加速</b><small>${s.pending?'暂停':'剩余'} ${boostTimer()}</small>`:
        svg('M14 2 4 14h7l-1 8 10-13h-7z')+'挂机加速','boost-entry','',false,'挂机加速')}
      ${btn('go',icon(6,46,true)+'副本试炼','dungeon-entry','dungeon')}
      ${btn('go','挑战首领 '+(alertCount()?'('+alertCount()+')':'›'),'cta boss-button','boss')}
      <nav class="dock">${links.map(([k,label,n])=>btn('go',(n===-2?'<i class="store-mark" aria-hidden="true">'+icon(12,69)+'</i>':n<0?extra(s.pet,70):icon(n,72,true))+'<span>'+label+(k==='guild'&&world.incoming.length?' •':'')+'</span>','dock-link',k)).join('')}</nav>`;
  }
  const clock=ms=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(v=>String(v).padStart(2,'0')).join(':');
  function remainingTime(b=s.boost){
    const elapsed=s.pending?0:Math.max(0,performance.now()-lastSync);
    return clock(Math.ceil(Math.max(0,b.remainingMs-elapsed)/1000)*1000);
  }
  const boostTimer=b=>`<span class="boost-time" data-multiplier="${b?.multiplier??0}">${remainingTime(b)}</span>`;
  const boosts=()=>boostPanel({s,btn,amount,dialog,popup,send,timer:boostTimer,toast});
  setInterval(()=>{
    if(!s?.boost||s.pending||document.hidden)return;
    const remaining=remainingTime();
    stage.querySelectorAll('.boost-time').forEach(node=>{
      const layer=s.boost.layers?.find(b=>b.multiplier===Number(node.dataset.multiplier));
      node.textContent=layer?remainingTime(layer):remaining;
    });
  },1000);
  function refreshBoostUi(old){
    if(popup.classList.contains('boost-dialog'))boosts().refresh();
    const changed=old?.pending?.id!==s.pending?.id || old?.bagUsed!==s.bagUsed || old?.bagMax!==s.bagMax ||
      old?.fastPick?.item.id!==s.fastPick?.item.id || old?.boost?.multiplier!==s.boost?.multiplier;
    if((popup.classList.contains('income-dialog') && (changed||old?.kills!==s.kills)) ||
       (popup.classList.contains('pending-dialog') && changed)){
      const focus=popup.querySelector(':focus')?.dataset.action;
      offline();
      if(focus)popup.querySelector(`[data-action="${focus}"]`)?.focus({preventScroll:true});
    }
  }
  function offline(){
    const p=s.pending;
    const pick=s.fastPick;
    const status=s.boost?`${s.boost.multiplier} 倍加速 · ${p?'暂停':'剩余'} ${boostTimer()}`:'当前常速挂机';
    const candidate=pick && !(p && 'nextPick' in p)?`<div class="row boost-pick">
      <b>${esc(pick.item.name)} +${pick.item.lv}</b><span>加速候选 ${pick.seen}/25</span>
      ${btn('keepPick',s.bagUsed>=s.bagMax?'背包已满':'收下候选','cta short',pick.item.id,s.bagUsed>=s.bagMax)}</div>`:'';
    if(!p)return dialog('挂机收益',`<div class="summary">${icon(7,94,true)}<div><h3>${s.stage.name} · ${s.stage.no} 关</h3><p>已击杀 ${s.kills} 只 · 背包 ${s.bagUsed}/${s.bagMax}</p></div></div>
       <div class="row">${stat('强化石',fmt(s.stone))}${stat('宝石',fmt(s.gem))}${stat('宠粮',fmt(s.food))}</div>
       <div class="row boost-summary"><b>${status}</b>${btn('boosts','挂机加速','cta white short')}</div>
       ${candidate}
       ${s.boost?'<p class="tip">在线加速每 25 件新掉落保留战力最高的一件，其余按系统价回收。</p>':''}
       <p class="tip">在线收益自动入账。离开满 1 分钟后，回到游戏可领取最多 12 小时的收益及 24 件装备。未领取时挂机暂停。</p>`,
       btn('close','返回游戏','cta white')+btn('go','打开背包','cta','bag'),'income-dialog');
    const full=p.missing>0;
    dialog(p.reason==='full'?'背包已满':'离线战利品',`<div class="offline-stats">
      <div><small>实际时长</small><strong>${clock(p.elapsed)}</strong></div>
      <div><small>有效时长</small><strong>${clock(p.ms)}</strong></div>
      ${p.boostMs?`<div><small>${p.segments?'多档分段加速':'其中 '+p.multiplier+' 倍加速'}</small><strong>${clock(p.boostMs)}</strong></div>`:''}
      <div><small>击杀</small><strong>${fmt(p.kills)} 只</strong></div></div>
      <p class="tip">${full?'请先腾出 '+p.missing+' 格空间。':'挂机已暂停，领取后恢复。'}${s.boost?status:'离线收益上限 12 小时。'}</p>
      <div class="drops">${p.items.slice().sort((a,b)=>b.power-a.power).map(i=>`<div>${tile(i,85)}<small>${i.name}</small></div>`).join('')}</div>
      <div class="payout">${amount(13,p.gold+p.autoGold)}${amount(15,p.stone)}<b>经验 +${fmt(p.exp)}</b></div>
      <p class="tip">${p.luck?'幸运宝石 +'+p.luck+' · ':''}${p.ward?'保护符 +'+p.ward+' · ':''}${p.spirit?'升品石 +'+p.spirit+' · ':''}宝石 +${p.gem} · 宠粮 +${p.food} · 装备 ${p.items.length} 件${p.autoCount?" · 自动回收 "+p.autoCount+" 件":""}${p.dia?' · 钻石 +'+fmt(p.dia):''}</p>${candidate}`,
      btn('close','稍后领取','cta white')+btn('boosts','挂机加速','cta white')+(full?btn('go','整理背包','cta','bag'):btn('claim','全部领取','cta',p.id)),'loot-dialog pending-dialog');
  }
  function maps(){
    const offset=ui.chapter*3;
    return head('选择地图')+`<section class="regions">${[offset,offset+1,offset+2].map(r=>`<article class="glass">
       <div class="place ${mapArt(r)}"><h2>${r+1} · ${s.stages[r*3].name}</h2>
       ${btn('catalogRegion','装备图鉴','folio',r)}</div>
       ${s.stages.slice(r*3,r*3+3).map((t,j)=>{
          const k=r*3+j,locked=k>s.unlocked;
          return btn('zone',monster(k,73)+`<span><b>${t.no} · ${t.monster}</b><small>战力 ${fmt(t.need)} · ${t.loot}</small></span><strong>${locked?'未开':s.map===k?'当前':'进入'}</strong>`,'zone '+(s.map===k?'current':''),k,locked);
       }).join('')}</article>`).join('')}</section>
       <div class="chart-pages"><span>已开放 ${s.unlocked+1} / ${s.stages.length} 关</span>
       ${[0,1,2,3,4].map(k=>btn('chapter',(k*3+1)+' – '+(k*3+3)+' 章',ui.chapter===k?'chosen':'',k)).join('')}</div>`;
  }
  const rooms=['duel','deepice','deeplava'];
  const resourceArt=['escort','study','mine','vault'];
  function catalog(){
    return catalogPanel({s,ui,head,btn,monster,mapArt,fmt});
  }
  async function expedition(id){
    const reply=await send({type:'resource',id});
    if(!reply || ui.page!=='dungeon')return;
    const detail=reply.win?prizeText(reply.rewards):'挑战值不足，未扣次数。更换装备或培养同伴后再来。';
    const items=reply.items||[];
    dialog(reply.win?'挑战成功':'挑战未通过',`<p>${detail}</p><div class="drops">${items.map(i=>tile(i,85)).join('')}</div>`,
      btn('close','返回副本','cta white')+(items.length?btn('drop','查看掉落','cta',items[0].id):''));
  }
  function dungeon(){
    const nav=`<div class="room-choices">${[...world.dungeon.rooms,...world.resources].map((r,k)=>btn('room',r.name,(ui.room??0)===k?'chosen':'',k)).join('')}</div>`;
    if(ui.room>=rooms.length){
      const k=ui.room-rooms.length;
      return art(resourceArt[k],false)+'<div class="vignette"></div>'+back('副本试炼')+nav+
        resourcePanel(world.resources[k],btn,stat,fmt);
    }
    const {remaining,max,rooms:list}=world.dungeon;
    const index=ui.room??0;
    const room=list[index];
    const locked=s.unlocked<room.unlock;
    const rival=world.players.find(x=>x.id===ui.foil && x.id!==world.me);
    return art(rooms[index])+ `<div class="vignette"></div>${back('副本试炼')}
      ${nav}
      <section class="glass trial"><div class="row"><h2>${room.name}</h2><b>${remaining>max?'余 '+remaining:remaining+' / '+max} 次</b>${btn('purchaseRun','＋','run-plus','dungeon:'+index,locked,'购买次数')}</div>
      ${stat('守卫战力',fmt(room.need))}${stat('我的战力',fmt(s.power))}
      <div class="row rival">${rival?face(rival.job,59):icon(6,57,true)}
        <div class="grow"><b>${rival?esc(rival.name):'独自闯关'}</b><p class="tip">${rival?'影像战力 '+fmt(rival.power):'未选择切磋对手'}</p></div>
        ${btn('foils','选择影像','cta short white')}</div>
      <p class="tip">通关获得装备、金币、宝石和宠粮。战胜对手的阵容影像可额外获得 ${(index+1)*20} 绑定钻石。对手不扣次数。</p>
      <div class="fill"></div><p class="tip">三个副本共用次数，通关才扣次数。</p>
      ${btn('raid',!remaining?'今日次数已用完':locked?'先解锁'+s.stages[room.unlock].name:'开始试炼','cta',index,locked||!remaining)}</section>`;
  }
  function foils(){
    const others=world.players.filter(x=>x.id!==world.me);
    dialog('选择阵容影像',others.map(x=>`<div class="ally">${face(x.job,62)}
      <div class="grow"><b>${esc(x.name)}</b><p>${x.job} · 战力 ${fmt(x.power)}</p></div>
      ${btn('foil','选择','cta short',x.id)}</div>`).join('')||'<p>其他玩家加入后即可切磋。</p>',btn('foil','独自闯关','cta',''));
  }
  async function raid(room){
    const rival=world.players.find(x=>x.id===ui.foil);
    const result=await send({type:'dungeon',room,...(rival?{id:rival.id}:{})});
    if(!result)return;
    if(!result.win)return dialog('未能击败守卫','<p>本次未消耗次数，可换装或强化后再来。</p>',btn('close','返回试炼'));
    const {gold,gem,food,boundDia}=result.rewards;
    dialog('试炼通过',`<div class="summary">${tile(result.item,102)}<div><h3>${result.item.name} +${result.item.lv}</h3><p>${result.item.affix}</p></div></div>
      ${rival?stat('与 '+esc(rival.name)+' 切磋',result.duelWin?'胜利':'惜败'):''}
      ${stat('金币',amount(13,gold))}${stat('材料','宝石 +'+gem+' · 宠粮 +'+food)}
      ${boundDia?stat('切磋奖励',amount(16,boundDia)):''}`,btn('close','继续试炼','cta white')+btn('drop','查看掉落','cta',result.item.id));
  }
  function store(){
    const notes={food:'喂养宠物',gem:'镶嵌装备',stone:'强化装备',luck:'提升追加成功率',ward:'保护强化等级',spirit:'宠物升品'};
    return head('系统商店')+`<section class="goods">${s.shop.map(item=>
      `<article class="glass product"><div class="row">${supplyIcon(item.icon)}<div class="grow"><h2>${item.name} × ${item.count}</h2><p>${notes[item.key]}</p></div></div>
      <div class="stock">持有 ${fmt(s[item.key])}</div>
      <div class="two">${['gold','dia'].map(k=>btn('shopItem',amount(k==='gold'?13:14,item[k]),'cta short white',item.key+':'+k,false,item.name+(k==='gold'?'金币购买':'钻石购买'))).join('')}</div></article>`).join('')}</section>
      <div class="map-guide">每次可选 1 至 100 份 · 购买后直接入账 · 道具不占背包格数</div>`;
  }
  function shopItem(value,qty=1){
    const [key,currency]=value.split(':');
    const item=s.shop.find(o=>o.key===key);
    const packs=Math.max(1,Math.min(100,qty));
    const cost=item[currency]*packs;
    const label=currency==='gold'?'金币':'流通钻石';
    ui.purchase={type:'shopBuy',key,currency,packs,cost};
    dialog('购买'+item.name,`<div class="row purchase">${supplyIcon(item.icon)}<div class="grow"><h3>${item.name} × ${fmt(item.count*packs)}</h3><p>持有 ${fmt(s[key])} → ${fmt(s[key]+item.count*packs)}</p></div></div>
      <div class="quantity">${btn('packs','−','text-btn',-1,packs===1)}<b>${packs} 份</b>${btn('packs','＋','text-btn',1,packs===100)}${btn('packs','+10','text-btn',10,packs===100)}${btn('packs','最大','text-btn',100)}</div>
      ${stat('消耗'+label,fmt(cost))}${stat('当前余额',fmt(s[currency]))}`,cancel()+btn('shopPay',cost>s[currency]?'余额不足':'确认购买','cta','',cost>s[currency]));
  }
  function purchaseRun(value){
    const [kind,num]=value.split(':');
    const index=Number(num),cost=world.runPrices[kind];
    const name=kind==='boss'?world.bosses[index].name:kind==='resource'?world.resources[index].name:'普通副本';
    ui.runOffer={type:'buyRun',kind,index,cost,day:world.runDay};
    dialog('购买次数',`<h3>${name} · 今日次数 +1</h3><p class="tip">${kind==='boss'?'仅增加本人该首领的次数，单刷和助战共用。':kind==='resource'?'仅增加该资源副本次数。':'三个普通副本共用。'}每天 0 点重置，未用完的次数当天有效。</p>
      ${stat('消耗流通钻石',amount(14,cost))}${stat('当前余额',amount(14,s.dia))}`,cancel()+btn('payRun',s.dia>=cost?'确认购买':'钻石不足','cta','',s.dia<cost));
  }
  function pet(){
    return head('宠物')+`<section class="regions">${s.pets.map((p,k)=>`<article class="glass familiar">
      ${extra(k,158)}<h2>${p.name} <small>${p.rank}品 Lv.${p.lv}</small></h2><p>战力 ${fmt(p.power)}</p>
      <p class="tip">攻击 ${p.attack} · 防御 ${p.defense} · 生命 ${p.hp}</p>
      ${btn('pet',k===s.pet?'已出战':'出战','cta',k,s.pet===k)}
      ${p.promoteCost?btn('promote','升品 · '+p.promoteCost+' 升品石','cta short white',k,s.spirit<p.promoteCost):btn('feed',p.cost?'喂养 · '+p.cost+' 宠粮':'已满级','cta short white',k,!p.cost)}
      ${btn('feedBound','喂养 · 20 绑定钻石','text-btn',k,!p.cost)}</article>`).join('')}</section><div class="map-guide">${btn('shopItem','金币买宠粮','cta short white','food:gold')} ${btn('shopItem','钻石买宠粮','cta short white','food:dia')} 宠粮 ${s.food} · 升品石 ${s.spirit} · 每满 100 级升品，最高 10 品</div>`;
  }


  function summary(i){
    const worn=i.owner>=0?`角色 ${i.owner+1} · 已穿戴`:i.bound?'永久绑定':'可交易';
    return `<div class="summary">${tile(i,94)}<div><h3>${i.name} +${i.lv}</h3><p>${qualities[i.quality]} · ${i.job||i.slot} · ${worn}${i.catalogId?' · Lv.'+i.level:''}</p></div></div>
      ${stat('装备战力',fmt(i.power))}${stat('词条',i.affix)}
      <div class="compare"><div>${i.set}套装 · 追加 +${i.add} · 宝石 ${i.gem} 级</div>
      ${i.owner>=0?'已穿戴，卸下后仍永久绑定':i.delta==null?'切换至'+i.job+'可穿戴':`换装战力 <b class="${i.delta<0?'red':'green'}">${i.delta>=0?'+':''}${fmt(i.delta)}</b>`}</div>`;
  }
  function equipmentActions(i){
    return `<div class="two">${btn('forge','强化','cta white',i.id)}${i.owner>=0?btn('unequip','卸下','cta',i.id):i.delta==null?btn('roster','阵容','cta'):btn('wear','穿戴','cta',i.id)}</div>`;
  }
  function bag(){
    const list=allGear().filter(i=>i.owner===-1 && (!ui.slot||i.slot===ui.slot) &&
      (ui.filter==='全部'||(ui.filter==='可交易'?!i.bound:i.delta>0)));
    const i=list.find(x=>x.id===ui.pick)||list[0];
    if(i)ui.pick=i.id;
    return head('背包')+btn('go','装备图鉴','cta short white open-book','catalog')+`<section class="sheet">
      <div class="glass locker"><div class="bag-tools">${tabs(['全部','提升','可交易'],ui.filter,'filter')}${btn('supplies','道具','text-btn')}${btn('expandMenu','扩容','text-btn')}${btn('accessories','首饰','text-btn')}</div>
      <div class="grid keep">${list.map(x=>btn('choose',tile(x,101,true),'gridbtn'+(x===i?' selected':''),x.id,false,x.name+' +'+x.lv)).join('')||'<p class="empty">暂无装备</p>'}</div>
      <div class="footnote">${ui.slot?btn('filter',ui.slot+' ×','text-btn','全部'):`<span>${icon(12,38)} 背包 ${s.bagUsed} / ${s.bagMax}</span>`}
      ${btn('roster',main().job+' · 切换','text-btn')}${btn('salvage','批量回收','text-btn')}<b>战力 ${fmt(s.power)}</b></div></div>
      <div class="glass inspect">${itemDetails(i)}</div></section>`;
  }
  function itemDetails(i){
    return i?summary(i)+`<div class="fill"></div>
        ${i.owner>=0?`<p class="tip">${i.set} · ${s.bag.filter(x=>x.set===i.set && x.owner===i.owner).length} 件，每 2 件增加 120 攻击</p>`:
          '<div class="row sale">'+btn('sell','系统回收','text-btn',i.id)+btn('list',i.bound?'已绑定':'上架市场','text-btn',i.id,i.bound)+'</div>'}
        ${!i.bound && i.delta!=null?'<small class="binding">穿戴即永久绑定，无法上架</small>':''}${equipmentActions(i)}`:'<p class="empty">选择左侧装备查看属性</p>';
  }
  function forge(){
    const gear=allGear();
    const i=find(ui.pick)||gear[0];
    if(!i)return head('强化')+'<div class="absolute-center">'+btn('go','前往市场','cta','market')+'</div>';
    ui.pick=i.id;
    return head('强化')+`<section class="forge-body">
      <div class="forge-stage">${forgePreview(i)}
       <div class="strip keep">${gear.map(x=>btn('choose',tile(x,78,true),'gridbtn'+(x===i?' selected':''),x.id,false,x.name+' +'+x.lv)).join('')}</div></div>
      <div class="glass upgrade">${forgeControls(i)}</div></section>`;
  }
  function forgePreview(i){
    return `<div class="seal"><div class="orbit"></div><div class="orbit second"></div>${itemIcon(i,245)}</div><h2>${i.name} <b>+${i.lv}</b></h2>`;
  }
  function forgeControls(i){
    const up=ui.mode==='强化', add=ui.mode==='追加', cost=i.cost;
    const level=up?i.lv:add?i.add:i.gem;
    const max=up?15:add?10:5;
    const action=up?'upgrade':add?'add':'gem';
    const optional=level<max && (up?level>=10:add && i.addRate<100);
    const stock=up?s.ward:s.luck;
    if(!optional || !stock || ui.lastForge!==i.id+action+level)ui.useItem=false;
    ui.lastForge=i.id+action+level;
    return `${tabs(['强化','追加','镶嵌'],ui.mode,'mode')}
      ${stat(ui.mode+'等级',level+' → '+Math.min(max,level+1))}
      ${stat('装备战力',fmt(i.power)+(up?' → '+fmt(i.preview):''))}
      ${up?stat('强化石',amount(15,s.stone)+' / '+cost.stone)+stat('金币',amount(13,cost.gold)):
        add?stat('所需金币',amount(13,i.addCost)):stat('宝石',supplyIcon(4)+s.gem+' / '+i.gemCost)}
      ${optional?btn('toggleItem',supplyIcon(up?1:0)+(ui.useItem?'☑ ':'☐ ')+(up?'保护符 · 失败不降级':'幸运宝石 +20%')+' × '+stock,'text-btn','',!stock):''}
      <div class="fill"></div><p class="tip">${level===max?'已达等级上限':up?`成功率 ${cost.rate}% · ${ui.useItem?'失败不降级':level>=10?'失败有 35% 概率降 1 级':'失败不降级'}，消耗材料。`:add?'成功率 '+Math.min(100,i.addRate+(ui.useItem?20:0))+'% · 失败不降级，消耗材料。':'镶嵌提升属性，最高 5 级。'}</p>
      ${btn(action,level===max?'已满级':ui.mode+'至 +'+(level+1),'cta',i.id,level===max)}`;
  }
  // 点选背包或强化栏时保留整排图标、滚动位置和焦点，只替换本件的说明。
  function selectItem(item){
    if(!item)return;
    ui.pick=item.id;
    const chosen=scene.querySelector(`.gridbtn[data-value="${CSS.escape(item.id)}"]`);
    if(!chosen || displayed!==s)return render(true);
    scene.querySelector('.gridbtn.selected')?.classList.remove('selected');
    chosen.classList.add('selected');
    if(ui.page==='bag')scene.querySelector('.inspect').innerHTML=itemDetails(item);
    else if(ui.page==='forge'){
      const stage=scene.querySelector('.forge-stage');
      stage.querySelector('.seal').remove();
      stage.querySelector('h2').remove();
      stage.insertAdjacentHTML('afterbegin',forgePreview(item));
      scene.querySelector('.upgrade').innerHTML=forgeControls(item);
    }else render(true);
  }
  function options(){
    dialog('设置',`<p class="tip">${esc(me().name)} · ID ${world.me} · ${world.test?'测试区':'星辉一区'}</p>
      <div class="option-grid">${btn('light',light?'关闭动态光效':'开启动画光效','text-btn')}${btn('sound',soundOn()?'关闭音效':'开启音效','text-btn')}
      ${btn('fullscreen','切换全屏','text-btn')}${btn('logout','切换账号','text-btn')}</div>
      ${world.admin?'<label class="price">测试口令<input id="cheat" autocomplete="off"></label>'+btn('testMoney','测试加币','text-btn'):''}
      <p class="tip">离开满 1 分钟后转为离线结算，最长 12 小时。首次穿戴后装备永久绑定。</p>`,btn('close','返回游戏'));
  }
  async function request(endpoint,body){
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    try{
      const response=await fetch('/api/'+endpoint,{method:'POST',signal:controller.signal,
        headers:{'Content-Type':'application/json',...(session?{Authorization:'Bearer '+session.token}:{})},body:JSON.stringify(body)});
      const data=await response.json();
      if(!response.ok)throw Object.assign(new Error(data.error||'操作失败'),{status:response.status});
      return data;
    }finally{clearTimeout(timeout);}
  }
  let syncing, report='', lastSync=0;
  async function update(a,scope=scopeFor(ui.page)){
    const revision=a.type==='sync'?s?.bagRevision:undefined;
    const data=await request('idle',{...a,scope,bagRevision:revision});
    const before=s, notice=world?.notice?.id;
    const append=data.s?.bagStart!==undefined;
    if(append){
      if(!before || data.s.bagStart!==before.bag.length || before.bagRevision!==revision){
        // 缺少基础数据时重新请求完整快照，绝不重放购买等写操作。
        return updateFull(scope);
      }
      data.s.bag=data.s.bag.length?before.bag.concat(data.s.bag):before.bag;
      data.s.stages=before.stages;
      data.s.unlockAt=before.unlockAt;
    }
    s=data.s;world=data.world;lastSync=performance.now();
    if(s && before && a.type==='sync'){
      if(world.notice?.id && world.notice.id!==notice)toast(world.notice.text);
      const newKills=s.kills-before.kills;
      if(newKills>0){
        let loot;
        if(append)loot=s.bag[before.bag.length];
        else {
          const owned=new Set(before.bag.map(i=>i.id));
          loot=s.bag.find(x=>!owned.has(x.id));
        }
        report=loot?'获得 '+loot.name+' +'+loot.lv:'击败 '+newKills+' 只 · 金币 +'+fmt(s.gold-before.gold);
        const recycled=(s.recycled??0)-(before.recycled??0);
        if(recycled>0)report='满包回收 '+recycled+' 件 · 金币 +'+fmt(s.recycleGold-(before.recycleGold??0));
        if(ui.page==='home' && !popup.open && !s.pending && before.map===s.map){
          if(loot)sound('reward');
          if(light)showDefeat(loot);
        }
      }
    }
    return data;
  }
  async function updateFull(scope){
    const data=await request('idle',{type:'sync',scope});
    s=data.s;world=data.world;lastSync=performance.now();
    return data;
  }
  function showFailure(err){
    if(err.status===401){session=null;s=world=null;localStorage.removeItem(key);close();ui.page='login';render();}
    if(!err.status||err.status>=500){
      connected=false;
      stage.classList.add('disconnected');
    }
    toast(err.status?err.message:'连接中断，请检查网络并重新连接');
  }
  function online(){
    connected=true;
    stage.classList.remove('disconnected');
  }
  async function enter(){
    if(busy)return;
    busy=true;
    try{
      if(!session){
        const username=$('#account').value.trim(),password=$('#pass')?.value;
        session=await request(ui.auth==='游客'?'auth/guest':ui.auth==='注册'?'register':'login',
          ui.auth==='游客'?{name:username}:{username,password,displayName:username});
        localStorage.setItem(key,JSON.stringify(session));
      }
      await update({type:'sync'});
      if(!s)await update({type:'create',job:ui.job,requestId:nonce()});
      online();
      go('home');
      if(s.pending)offline();
    }catch(err){showFailure(err);}finally{busy=false;}
  }
  function nonce(){
    return Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join('');
  }
  async function send(a){
    if(busy)return null;
    busy=true;
    try{
      if(syncing)await syncing;
      if(!s)return null;
      const data=await update({...a,requestId:nonce()});
      online();
      if(a.type==='list'){ui.soc??={};ui.soc.tab='我的上架';}
      if(a.type==='add'||a.type==='upgrade')ui.useItem=false;
      if(a.type==='map')report='';
      if(a.type==='chat')$('#soc-text')?.blur();
      close();
      render(true);
      if(data.msg)toast(data.msg);
      if(['upgrade','add','gem'].includes(a.type)){
        if(!data.msg?.includes('失败'))$('.seal')?.classList.add('forged');
        sound('magic');
      }else if(data.win!==false && ['buy','claim','equip','feed','fight','dungeon','resource','recruit','feedBound'].includes(a.type))sound('reward');
      return data;
    }catch(err){showFailure(err);return null;}finally{busy=false;}
  }
  // 仅在屏幕还对应上一份快照时更新变动的数字。换装、其他设备写入或弹窗遮挡后回到完整刷新。
  let displayed;
  function refreshNumbers(old,previousWorld){
    if(!old || displayed!==old || s.bagStart===undefined || old.power!==s.power ||
       old.map!==s.map || old.main!==s.main || old.pending?.id!==s.pending?.id ||
       old.gameSpeed!==s.gameSpeed || old.heroes.length!==s.heroes.length)return false;
    if(ui.page==='home'){
      const invited=previousWorld.invites.filter(i=>i.to===previousWorld.me&&!i.accepted).length;
      if(invited!==alertCount() || previousWorld.incoming.length!==world.incoming.length ||
         previousWorld.players.find(p=>p.id===world.me)?.name!==me().name)return false;
      if(s.progress!==old.progress && old.progress<s.stage.goal) {
        $('.map small').textContent=(s.progress>=s.stage.goal?'已通关':s.progress+' / '+s.stage.goal)+' · 切换地图';
      }
      if(!s.pending){
        if(report && $('#report').textContent!==report)$('#report').textContent=report;
        $('#bar').style.width=(100*(1-s.fraction))+'%';
      }
    }else if(ui.page==='hero'){
      if(old.bagRevision!==s.bagRevision || old.heroes[s.main].lv!==main().lv)return false;
    }else if(ui.page==='bag'){
      if(s.bag!==old.bag || s.bagMax!==old.bagMax)return false;
    }else if(ui.page==='maps'){
      if(old.unlocked!==s.unlocked)return false;
    }else return false;
    const values=['gold','dia','boundDia'];
    if(values.some(k=>old[k]!==s[k])){
      scene.querySelectorAll('.wallet .currency').forEach((node,index)=>{
        const k=values[index];
        if(old[k]===s[k])return;
        node.lastChild.textContent=fmt(s[k]);
        node.setAttribute('aria-label',node.title+' '+s[k]);
      });
    }
    displayed=s;
    return true;
  }
  function sync(){
    if(!session||busy||syncing||document.hidden)return;
    syncing=(async()=>{
      const old=s,previousWorld=world;
      try{
        await update({type:'sync'}); online();
        if(!s){ui.page='login';render();return;}
        if(ui.page==='login')ui.page='home';
        if(!old||!popup.open){
          if(!refreshNumbers(old,previousWorld))render(true,true);
        }
        else if(popup.classList.contains('roster-dialog'))roster();
        else refreshBoostUi(old);
        if(s.pending && !old?.pending&&!popup.open)offline();
      }catch(err){showFailure(err);}finally{syncing=null;}
    })();
    return syncing;
  }
  // 一次轮询可能结算多只怪，画面只演一次。战利品取自服务端已经入包的装备。
  function showDefeat(loot){
    const field=$('.battlefield');
    if(!field || window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    field.querySelector('.monsters').animate([
      {opacity:1},{opacity:0,offset:.35},{opacity:0,offset:.57},{opacity:1},
    ],{duration:660,easing:'ease-out'});
    if(!loot)return;
    const drop=document.createElement('div');
    drop.className='field-loot '+loot.quality;
    drop.innerHTML=itemIcon(loot,86)+'<b>'+esc(loot.name)+' +'+loot.lv+'</b>';
    field.append(drop);
    drop.addEventListener('animationend',()=>drop.remove(),{once:true});
  }
  function battle(){
    if(s.pending||!connected)return;
    const tick=()=>{
      if(document.hidden||popup.open||!connected||s.pending)return;
      const progress=(s.fraction+Math.max(0,performance.now()-lastSync)*s.killsPerMin/60000)%1;
      $('#bar').style.width=(100*(1-progress))+'%';
      $('#number').textContent='−'+fmt(s.attack);
      $('#number').classList.remove('burst');void $('#number').offsetWidth;
      $('#number').classList.add('burst');
      sound(main().job==='魔法师'?'magic':'slash',.12);
    };
    $('#bar').style.width=(100*(1-s.fraction))+'%';
    if(report)$('#report').textContent=report;
    battleTimer=setTimeout(()=>{tick();battleTimer=setInterval(tick,2000);},1260);
  }
  function render(keep=false,poll=false){
    stage.classList.toggle('no-glow',!light);
    displayed=s;
    const pages={login,home,hero,bag,forge,pet,maps,dungeon,catalog,store};
    const clean=keep && scene.classList.contains('clean');
    const scroll=keep?Array.from(scene.querySelectorAll('.keep'),n=>[n.scrollLeft,n.scrollTop]):[];
    const chat=keep?$('#soc-text'):null;
    const focus=chat && document.activeElement===chat;
    if(focus && ui.page==='guild')return;
    // 图鉴正在翻页时保留当前的图标节点，避免轮询将触摸中的目标替换掉。
    if(poll && ui.page==='catalog' && scene.querySelector('.catalog-grid')){
      const fresh=document.createElement('template');
      fresh.innerHTML=catalog();
      for(const sel of ['.wallet','.chapter-title p','.catalog-detail']){
        const active=scene.querySelector(sel),updated=fresh.content.querySelector(sel);
        if(active.innerHTML!==updated.innerHTML)active.innerHTML=updated.innerHTML;
      }
      const marks=fresh.content.querySelectorAll('.catalog-grid button');
      scene.querySelectorAll('.catalog-grid button').forEach((b,k)=>{
        const mark=b.querySelector('em'), next=marks[k].querySelector('em');
        if(next && !mark)b.append(next);
        if(mark && !next)mark.remove();
      });
      return;
    }
    // 只更新 HUD。保留正在播放的攻击帧、宠物及技能特效。
    if(poll && ui.page==='home' && scene.classList.contains('home')){
      const fresh=document.createElement('template');
      fresh.innerHTML=home();
      const currentStage=$('.battlefield')?.dataset.stage;
      if(currentStage && currentStage===fresh.content.querySelector('.battlefield').dataset.stage){
        for(const selector of ['.profile','.map','.wallet','.boss-button','.dock','.field-log','.boost-entry']){
          const next=fresh.content.querySelector(selector);
          const current=scene.querySelector(selector);
          if(current.innerHTML!==next.innerHTML)current.innerHTML=next.innerHTML;
        }
        if(report && !s.pending)$('#report').textContent=report;
        $('#bar').style.width=(100*(1-s.fraction))+'%';
        return;
      }
    }
    clearInterval(battleTimer);unmount?.();
    scene.className=ui.page+(clean?' clean':'');
    scene.innerHTML=pages[ui.page]?pages[ui.page]():socials().page(ui.page);
    if(chat && $('#soc-text'))$('#soc-text').value=chat.value;
    scene.querySelectorAll('.keep').forEach((n,i)=>{if(scroll[i])n.scrollTo(...scroll[i]);});
    if(!keep && $('.selected'))$('.selected').scrollIntoView({block:'nearest',inline:'nearest'});
    const levels=s?features.map(slot=>current(slot)?.lv??-1):[11,11,11];
    const adds=s?features.map(slot=>current(slot)?.add||0):[0,0,0];
    const fx=light?Array.from(scene.querySelectorAll('canvas'),c=>mountGlow(c,c.dataset.art,
      c.dataset.levels?.split(',').map(Number)||levels,c.dataset.adds?.split(',').map(Number)||adds,
      c.dataset.hues?.split(',').map(n=>n===''?null:Number(n))||(s?features.map(slot=>hue(current(slot))):[]))):[];
    unmount=()=>fx.forEach(f=>f());
    if(ui.page==='home')battle();
  }


  async function handle(action,v){
    if(action==='close')return close();
    if(action==='back')return backPage();
    if(action==='clean')return scene.classList.toggle('clean');
    if(action==='go')return go(v);
    if(action==='retry')return session?sync():enter();
    if(action==='enter')return enter();
    if(action==='auth'||action==='job'){
      if($('#account'))ui.account=$('#account').value;
      const pass=$('#pass')?.value;
      ui[action]=v;render();
      if(pass && $('#pass'))$('#pass').value=pass;
      return;
    }
    if(action==='logout')return dialog('切换账号','<p>退出后需重新登录。游客无法用密码找回，退出可能失去当前角色。</p>',cancel()+btn('signout','退出登录'));
    if(action==='signout'){localStorage.removeItem(key);location.reload();return;}
    if(!s||(action.startsWith('soc-') && socials().handle(action,v)))return;
    if(catalogAction(action,v,{ui,s,go,render}))return;
    const i=find(v);
    switch(action){
      case 'expedition':return expedition(Number(v));
      case 'chapter':ui.chapter=Number(v);return render();
      case 'offline':return offline();
      case 'boosts':return boosts().open();
      case 'chooseBoost':return boosts().choose(v);
      case 'buyBoost':return boosts().choose(v,true);
      case 'keepPick':if(await send({type:'keepPick',id:v}) && s.pending)offline();return;
      case 'options':return options();
      case 'light':light=!light;localStorage.setItem('qiji:idle:fx',light?'on':'off');render();return options();
      case 'sound':switchSound();sound('reward');return options();
      case 'fullscreen':
        try{
          if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();
        }catch{toast('当前浏览器不支持全屏');}
        return;
      case 'testMoney':return $('#cheat')?.value.trim()==='show me the money'?send({type:'adminGrant'}):toast('测试口令不正确');
      case 'purchaseRun':return purchaseRun(v);
      case 'payRun':return send(ui.runOffer);
      case 'shopItem':return shopItem(v);
      case 'packs':{
        const {key,currency,packs}=ui.purchase;
        const price=s.shop.find(i=>i.key===key)[currency];
        return shopItem(key+':'+currency,v==='100'?Math.floor(s[currency]/price):packs+Number(v));
      }
      case 'shopPay':return send(ui.purchase);
      case 'reserveMenu':return dialog('调整阵容','<p>候补角色和装备将与所选位置一起交换。候补期间不计入战力，也不获得经验。</p>'+s.heroes.map((h,index)=>btn('swapReserve','换下 '+(index+1)+' · '+h.job+' Lv.'+h.lv,'cta short white',index)).join(''),cancel());
      case 'swapReserve':if(await send({type:'swapReserve',index:Number(v)}))roster();return;
      case 'roster':return roster();
      case 'room':ui.room=Number(v);return render();
      case 'foils':return foils();
      case 'foil':ui.foil=Number(v);close();return render();
      case 'raid':return raid(Number(v));
      case 'drop':return go('bag',v);
      case 'main':return send({type:'main',index:Number(v)});
      case 'recruitMenu':return dialog('选择新角色','<p>可以选择重复职业。每位角色有独立的装备和等级。</p>',jobs.map(j=>btn('recruit',j,'cta short',j)).join(''));
      case 'recruit':if(await send({type:'recruit',job:v}))roster();return;
      case 'promote':case 'pet':case 'feed':case 'feedBound':return send({type:action,index:Number(v)});
      case 'zone':if(await send({type:'map',map:Number(v)}))go('home');return;
      case 'accessories':return dialog('首饰管理',['戒指','项链'].map(slot=>{
        const item=current(slot);
        return '<div class="row"><b>'+slot+'</b>'+btn(item?'detail':'slot',item?item.name+' +'+item.lv:'选择'+slot,'cta short white',item?.id||slot)+'</div>';
      }).join(''),btn('close','返回背包'));
      case 'supplies':return dialog('我的道具',[
        ['幸运宝石',s.luck,'追加成功率 +20 个百分点 · 每 80 杀'],
        ['强化保护符',s.ward,'强化 +10 起防降级 · 每 180 杀'],
        ['升品石',s.spirit,'宠物满 100 级升品 · 每 500 杀'],
        ['强化石',s.stone,'强化装备 · 每 3 杀'],
        ['宝石',s.gem,'镶嵌装备 · 每 10 杀'],
        ['宠粮',s.food,'喂养宠物 · 每 5 杀']
      ].map(([name,count,info],n)=>'<div class="supply-line">'+supplyIcon(n)+'<b>'+name+' × '+fmt(count)+'</b><span>'+info+'</span></div>').join(''),
        btn('go','培养宠物','cta white','pet')+btn('go','去强化','cta','forge'),'supplies');
      case 'expandMenu':{
        const o=s.expansion;
        ui.offer=o;
        return dialog('背包扩容','<h3>已用 '+s.bagUsed+' / '+s.bagMax+' 格'+(o?' → '+o.next+' 格':' · 已达上限')+'</h3>'+
          '<p>每次永久增加 20 格，上限 500 格。穿戴不占格。</p><p class="tip">满包先回收溢出的蓝紫装，再为橙装或挑战奖励回收未培养的低阶蓝紫装。已购买、绑定及橙装均保留。</p><p>累计回收 '+(s.recycled||0)+' 件 · 金币 +'+fmt(s.recycleGold||0)+'</p>',
          o?btn('expand',fmt(o.gold)+' 金币','cta white','gold')+btn('expand',o.dia+' 钻石','cta','dia'):btn('close','返回背包'));
      }
      case 'expand':return send({type:'expand',size:ui.offer.size,cost:ui.offer[v],currency:v});
      case 'slot':{
        const list=allGear().filter(x=>x.slot===v && x.owner===-1);
        go('bag',(list.find(x=>x.delta!=null)??list[0])?.id);
        ui.slot=v;
        return render();
      }
      case 'detail':return dialog('装备详情',summary(i)+btn('sell','系统回收','text-btn',v)+btn('slot','更换同部位','text-btn',i.slot),equipmentActions(i));
      case 'forge':ui.mode='强化';return go('forge',v);
      case 'filter':ui.slot='';ui.filter=v;return render();
      case 'mode':
        ui.mode=v;
        if(displayed!==s || !find(ui.pick))return render(true);
        scene.querySelector('.upgrade').innerHTML=forgeControls(find(ui.pick));
        return;
      case 'choose':return selectItem(i);
      case 'wear':return send({type:'equip',id:v,index:s.main});
      case 'sell':ui.sellOwner=i.owner;return dialog('系统回收',`<div class="summary">${tile(i,90)}<h3>${i.name} +${i.lv}</h3></div><p class="warning">${i.owner>=0?"已穿戴，回收后将移除装备。":""}回收后无法找回。可获得 ${currencyLabel(i.sell)}</p>`,cancel()+btn('recycle','确认回收','cta',v));
      case 'recycle':return send({type:'sell',id:v,wornBy:ui.sellOwner});
      case 'salvage':{
        const choices={'蓝装':'blue','紫装':'purple','橙装':'orange'};
        const selected=v||'蓝装',quality=choices[selected],isOrange=quality==='orange';
        const items=s.bag.filter(x=>!x.locked && !x.protected && x.owner===-1 && x.quality===quality)
          .sort((a,b)=>a.power-b.power).slice(0,24);
        const quote=items.reduce((n,x)=>n+(isOrange?x.sell.dia:x.sell.gold),0);
        ui.batch={type:'salvage',quality,ids:items.map(x=>x.id),quote};
        dialog('批量回收',`${tabs(Object.keys(choices),selected,'salvage')}
        <p class="tip">包含绑定、强化、追加和镶嵌装备。按战力从低到高选取最多 24 件。</p>
        <div class="drops">${items.map(x=>'<div>'+tile(x,76)+'<small>'+x.name+' · '+fmt(x.power)+'</small></div>').join('')}</div>
        <p class="warning">${items.length?'回收这 '+items.length+' 件'+selected+'后无法找回，获得 '+amount(isOrange?14:13,quote):'没有符合条件的'+selected}</p>`,
        cancel()+btn('confirmSalvage','确认回收'+selected,'cta','',!items.length),'loot-dialog salvage-dialog');
        return popup.querySelector('.tabs .on').focus({preventScroll:true});
      }
      case 'confirmSalvage':return send(ui.batch);
      case 'list':return dialog('上架装备',`<div class="summary">${tile(i,86)}<h3>${i.name} +${i.lv}</h3></div>
          <label class="price">售价<select id="currency"><option value="dia">钻石</option><option value="gold">金币</option></select>
          <input id="price" type="text" maxlength="7" inputmode="numeric" value="100" autocomplete="off"></label>`,cancel()+btn('publish','确认上架','cta',v));
      case 'publish':{
        const price=$('#price').value.trim();
        if(!/^[1-9]\d{0,6}$/.test(price))return toast('请输入正整数价格');
        return send({type:'list',id:v,price:Number(price),currency:$('#currency').value});
      }
      case 'toggleItem':ui.useItem=!ui.useItem;scene.querySelector('.upgrade').innerHTML=forgeControls(find(ui.pick));return;
      case 'upgrade':return send({type:action,id:v,protect:!!ui.useItem});
      case 'add':return send({type:action,id:v,lucky:!!ui.useItem});
      case 'claim':case 'unequip':case 'gem':return send({type:action,id:v});
    }
  }
  stage.insertAdjacentHTML('beforeend',btn('retry','连接中断 · 重连','retry'));
  stage.addEventListener('click',e=>{
    if(e.target===popup)return close();
    const b=e.target.closest('button[data-action]');
    if(!b || b.disabled || busy)return;
    const action=b.dataset.action;
    if(action!=='sound')sound('tap',.22);
    handle(action,b.dataset.value).catch(err=>{console.error(err);toast('操作未完成，请刷新后重试');});
  });
  document.addEventListener('keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'){e.preventDefault();backPage();}
    if(e.key==='Enter'&&e.target.matches('input')){
      const target={'soc-text':'soc-chat','soc-guild-name':'soc-create',price:'publish',account:'enter',pass:'enter',cheat:'testMoney'}[e.target.id];
      if(target){e.preventDefault();$(`[data-action="${target}"]`)?.click();}
    }
  });
  try{session=JSON.parse(localStorage.getItem(key));}catch{session=null;}
  if(session?.token){scene.textContent='正在连接游戏…';sync();}
  else render();
  setInterval(sync,5000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});

