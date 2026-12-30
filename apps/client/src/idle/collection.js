import { CATALOG, CATALOG_REGIONS, TIER_NAMES, catalogChance, qualityRates } from '../../../../packages/shared/src/idleCatalog.js';
import './collection.css';

function gearStyle({region,tier,icon},size){
  return `--sz:${size}px;background-image:url('/assets/gear/set-${region+1}.svg');background-position:${icon*100/12}% ${tier*20}%`;
}
export function gearIcon(item,size){
  return `<i aria-hidden="true" data-catalog="${item.catalogId}" class="sprite catalog-icon" style="${gearStyle(item,size)}"></i>`;
}

// 服务端每次同步都会换一份 s。只复用本次面板对应的快照，旧快照可随页面释放。
const panels = new WeakMap();
const tierItems = ui => {
  const level = ui.region * 6 + ui.tier;
  return [...CATALOG.slice(level * 12, level * 12 + 12), CATALOG[1080 + level]];
};

// 同一地区换阶仍使用同一张图集和同一组部位，只更换图标坐标、名称和持有标记。
function updateGrid(grid, ui, seen) {
  for (const [i,item] of tierItems(ui).entries()) {
    const button = grid.children[i];
    const icon = button.querySelector('.catalog-icon');
    button.setAttribute('aria-label', item.name);
    icon.dataset.catalog = item.catalogId;
    icon.setAttribute('style', gearStyle(item, 100));
    const mark = button.querySelector('em');
    if (seen.has(item.catalogId)) {
      if (!mark) button.insertAdjacentHTML('beforeend', '<em>已得</em>');
    } else mark?.remove();
  }
}

function refreshSelection(s, ui, action) {
  const cached = panels.get(s);
  if (!cached || cached.ctx.ui !== ui || cached.region !== ui.region) return false;
  const panel = globalThis.document?.querySelector('#scene.catalog > .codex');
  const grid = panel?.querySelector('.catalog-grid');
  const detail = panel?.querySelector('.catalog-detail');
  const choices = action === 'tier' ? panel?.querySelector('.tier-rail') : grid;
  const chosen = choices?.children[ui[action]];
  if (!grid || grid.childElementCount !== 13 || !detail || !chosen) return false;

  // 原来的整页替换会移除焦点。保留按钮后仍在选中时结束本次按键操作。
  if (panel.contains(document.activeElement)) document.activeElement.blur();
  choices.querySelector('.chosen')?.classList.remove('chosen');
  chosen.classList.add('chosen');
  if (action === 'tier') updateGrid(grid, ui, cached.seen);
  detail.innerHTML = catalogDetail(cached.ctx);
  return true;
}

export function catalogAction(action,value,{ui,s,go,render}){
  const n=Number(value);
  if(action==='catalogRegion'){
    go('catalog');
    ui.region=n;
  }else if(action==='tier'||action==='entry'){
    ui[action]=n;
    if(refreshSelection(s,ui,action))return true;
  }else if(action==='browse')ui.region=(ui.region+n+CATALOG_REGIONS.length)%CATALOG_REGIONS.length;
  else if(action==='regionMaps'){
    go('maps');ui.chapter=Math.floor(ui.region/3);
  }else if(action==='owned'){
    if(!s.bag.some(i=>i.id===value))return true;
    go(s.bag.find(i=>i.id===value).owner>=0?'forge':'bag',value);return true;
  }else return false;
  render();
  return true;
}
export function catalogPanel(ctx){
  const {s,ui,head,btn,mapArt,fmt}=ctx;
  const {region,tier}=ui;
  const area=CATALOG_REGIONS[region];
  const seen=new Set(s.bag.map(i=>i.catalogId).filter(Boolean));
  panels.set(s,{ctx,seen,region});
  return head('装备图鉴')+`<div class="codex">
    <section class="glass catalogue">
      <div class="chapter-title ${mapArt(region)}">
      ${btn('browse','‹','turn',-1,false,'上个区域')}
      <div><h2>第 ${region+1} 章 · ${area.name}</h2><p>${area.set}套装 · 本区 78 件 · 当前持有 ${seen.size} / ${fmt(CATALOG.length)} 种</p></div>
      ${btn('browse','›','turn',1,false,'下个区域')}</div>
      <div class="tier-rail">${TIER_NAMES.map((name,t)=>btn('tier',name,tier===t?'chosen':'',t)).join('')}</div>
      <div class="catalog-grid">${catalogGrid(ctx,seen)}</div>
    </section>
    <section class="glass catalog-detail">${catalogDetail(ctx)}</section></div>`;
}

function catalogGrid({ui,btn},seen){
  const {entry}=ui;
  return tierItems(ui).map(i=>btn('entry',
    gearIcon(i,100)+'<span>'+i.name.slice(5)+'</span>'+(seen.has(i.catalogId)?'<em>已得</em>':''),
    entry===i.icon?'chosen':'',i.icon,false,i.name)).join('');
}

const pct=x=>(x*100).toFixed(3).replace(/\.?0+$/,'')+'%';
function catalogDetail({s,ui,btn,monster,fmt}){
  const {region,entry}=ui;
  const active=tierItems(ui)[entry];
  const own=s.bag.filter(i=>i.catalogId===active.catalogId).sort((a,b)=>b.power-a.power);
  const label={attack:'攻击',defense:'防御',hp:'生命'}[active.stat];
  const rate=(map,source)=>pct(catalogChance(active.catalogId,map,s.heroes,source));
  return `
      <div class="row">${gearIcon(active,108)}<div class="grow"><h2>${active.name}</h2>
      <p>编号 ${String(active.catalogId).padStart(4,'0')} · Lv.${active.level} · ${active.job||'通用'}</p></div></div>
      <div class="stat">蓝装基础${label}下限<b>+${fmt(active.value)}</b></div>
      <p class="tip">每次获得装备时，抽中这件的概率</p>
      ${active.stages.map(map=>`<div class="source-row">${monster(map,51)}<b>${s.stages[map].monster}</b><small>橙装 ${pct(qualityRates(map).orange)}</small><strong>${rate(map)}</strong></div>`).join('')}
      <div class="source-row"><b>区域首领</b><small>橙装 42%</small><strong>${rate(region*3+2,'boss')}</strong></div>
      <small class="tip">橙装率单独计算。武器概率已计入阵容职业。</small>
      ${own.length?btn('owned','查看已持有的 '+own.length+' 件','cta',own[0].id):btn('regionMaps','查看掉落区域','cta')}
    `;
}

export function prizeText(rewards){
  const labels={gold:'金币',exp:'每人经验',stone:'强化石',gem:'宝石',food:'宠粮',luck:'幸运宝石',ward:'强化保护符',spirit:'升品石',items:'装备'};
  return Object.entries(labels).filter(([key])=>rewards[key]).map(([key,name])=>name+' +'+rewards[key].toLocaleString('en-US')).join(' · ');
}
export function resourcePanel(room,btn,stat,fmt){
  return `<section class="glass trial">
    <div class="row"><h2>${room.name}</h2><b>${room.remaining>room.max?'余 '+room.remaining:room.remaining+' / '+room.max} 次</b>${btn('purchaseRun','＋','run-plus','resource:'+room.id,false,'购买次数')}</div>
    <p>第 ${room.tier} 层 · ${room.goal}</p>
    <p class="tip">${room.detail}</p>
    ${stat('所需挑战值',fmt(room.need))}${stat('我的挑战值',fmt(room.power))}
    <div class="supply"><p>通关奖励</p><strong>${prizeText(room.rewards)}</strong></div>
    <div class="fill"></div><p class="tip">随最高已解锁区域升层。每日次数独立，未通关不扣次数。</p>
    ${btn('expedition',room.remaining?'发起挑战':'今日次数已用完','cta',room.id,!room.remaining)}
  </section>`;
}
