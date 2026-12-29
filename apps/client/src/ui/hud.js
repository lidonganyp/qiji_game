import { EVT } from '@qiji/shared/protocol';
import { SLOT_LABELS } from '@qiji/shared/config/constants.js';
import manifest from '../assets/manifest.json';
import { spriteHtml, onIconAtlasReady } from './iconAtlas.js';
import {
  SLOT_ORDER, displayItemName, itemNameColor, equipFrameOf, qualityFrameOf,
  slotEmptyFrameOf, excellentBadgeFrame, setCrestFrameOf, setIdOf, setMetaOf,
  refineTier, refineLabel, itemPower, itemBasePower, splitAffixes,
  setProgress, setProgressList, qualityLabel, excellentTheme, isExcellentItem,
  diffActiveSets,
} from './equipmentUi.js';

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]));

/**
 * DOM HUD / 面板（纯展示 + 发意图事件，不计算数值）。
 * 世界层元素（名牌/血条/伤害数字/掉落特效）在 UIScene / WorldScene（Phaser）里。
 */
export class Hud {
  constructor({ net }) {
    this.net = net;
    this.uiRoot = document.getElementById('ui-root');
    this.visible = false;
    this.inventory = [];
    this.equipment = [];
    this.stats = null;
    this.lastActiveSets = null;
    this.tooltipItemId = null;
    this.bannerTimer = null;
    this.onSetActivated = null;
    this.onEquipmentChanged = null;
    this.build();
    this.bindKeys();
    onIconAtlasReady(() => this.onIconAtlasReady());
  }

  build() {
    const wrap = document.createElement('div');
    wrap.id = 'hud';
    wrap.className = 'hidden';
    wrap.innerHTML = `
      <div class="hud-bar" id="hud-top-left">
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px">
          <b id="hud-name" data-testid="hud-name" style="font-size:14px;color:#f0d582">无名侠客</b>
          <span style="font-size:12px;color:#93a0ba">Lv.<b id="hud-level" data-testid="hud-level">1</b></span>
        </div>
        <div class="hud-row"><span>生命</span><span><b id="hud-hp" data-testid="hud-hp">0</b> / <b id="hud-hp-max" data-testid="hud-hp-max">0</b></span></div>
        <div class="bar hp"><i id="hud-hp-bar"></i></div>
        <div class="hud-row"><span>真气</span><span><b id="hud-qi">0</b> / <b id="hud-qi-max">0</b></span></div>
        <div class="bar qi"><i id="hud-qi-bar"></i></div>
        <div class="hud-row"><span>经验</span><span><b id="hud-exp" data-testid="hud-exp">0</b> / <b id="hud-exp-next">0</b></span></div>
        <div class="bar exp"><i id="hud-exp-bar"></i></div>
      </div>
      <div class="hud-bar" id="hud-top-right">
        <div>金币 <b id="hud-gold" data-testid="hud-gold">0</b></div>
        <div>战力 <b id="hud-power" data-testid="hud-power">0</b></div>
        <div>在线 <b id="online-count" data-testid="online-count">1</b></div>
        <div id="hud-save" data-testid="hud-save" style="color:#7d8798">已连接</div>
      </div>
      <div id="hud-banner" data-testid="hud-banner"></div>
      <div id="hud-toast" data-testid="hud-toast"></div>
      <div id="hud-hint">WASD / 点击地面移动 · 点击怪物或空格攻击 · I 背包 · C 角色 · Esc 关闭</div>

      <div class="panel panel-wide" id="panel-inventory" data-testid="panel-inventory">
        <h3><span>背包（<b id="inv-count" data-testid="inv-count">0</b>/200）</span><button data-close="inventory">关闭</button></h3>
        <div class="inv-grid" id="inv-grid"></div>
      </div>
      <div class="panel panel-wide panel-character" id="panel-character" data-testid="panel-character">
        <h3><span>角色属性</span><button data-close="character">关闭</button></h3>
        <div class="char-layout">
          <div class="paperdoll" id="paperdoll" data-testid="paperdoll">
            <div class="equip-slots paperdoll-grid" id="equip-slots"></div>
          </div>
          <div class="char-side">
            <div class="stat-list" id="stat-list"></div>
            <h4 class="side-title">套装进度</h4>
            <div class="set-progress" id="set-progress" data-testid="set-progress"></div>
          </div>
        </div>
      </div>
      <div id="item-tooltip" data-testid="item-tooltip" class="hidden"></div>
    `;
    this.uiRoot.appendChild(wrap);
    this.root = wrap;

    this.root.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => this.closePanels());
    });
    this.root.querySelector('#inv-grid').addEventListener('click', (e) => {
      const cell = e.target.closest('[data-item-id]');
      if (cell) this.toggleEquip(cell.dataset.itemId);
    });
    this.root.querySelector('#equip-slots').addEventListener('click', (e) => {
      const cell = e.target.closest('[data-item-id]');
      if (cell) this.toggleEquip(cell.dataset.itemId);
    });

    ['#inv-grid', '#equip-slots'].forEach((selector) => {
      const host = this.root.querySelector(selector);
      host.addEventListener('mouseover', (e) => {
        const cell = e.target.closest('[data-item-id]');
        if (!cell) return;
        const item = this.findItem(cell.dataset.itemId);
        if (item) this.showTooltip(item, cell);
      });
      host.addEventListener('mouseout', (e) => {
        const cell = e.target.closest('[data-item-id]');
        if (!cell) return;
        if (e.relatedTarget && cell.contains(e.relatedTarget)) return;
        this.hideTooltip();
      });
    });
  }

  bindKeys() {
    window.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.key === 'i' || e.key === 'I') this.togglePanel('inventory');
      else if (e.key === 'c' || e.key === 'C') this.togglePanel('character');
      else if (e.key === 'Escape') this.closePanels();
    });
  }

  onIconAtlasReady() {
    this.renderInventory();
    this.renderCharacter();
  }

  show() {
    this.visible = true;
    this.root.classList.remove('hidden');
  }

  hideAll() {
    this.visible = false;
    this.root.classList.add('hidden');
    this.closePanels();
  }

  togglePanel(name) {
    const panel = this.root.querySelector(`#panel-${name}`);
    const open = panel.classList.contains('open');
    this.closePanels();
    if (!open) {
      panel.classList.add('open');
      this.renderInventory();
      this.renderCharacter();
    }
  }

  closePanels() {
    this.root.querySelectorAll('.panel').forEach(p => p.classList.remove('open'));
    this.hideTooltip();
  }

  updateStats(payload) {
    if (!payload) return;
    const nextActiveSets = Array.isArray(payload.stats?.activeSets) ? payload.stats.activeSets : null;
    const newlyActive = nextActiveSets ? diffActiveSets(this.lastActiveSets, nextActiveSets) : [];
    if (nextActiveSets) this.lastActiveSets = nextActiveSets;
    this.stats = payload;
    const set = (id, value) => {
      const el = this.root.querySelector(`#${id}`);
      if (el) el.textContent = value;
    };
    set('hud-level', payload.level ?? 1);
    set('hud-hp', payload.hp ?? 0);
    set('hud-hp-max', payload.maxHp ?? 0);
    set('hud-qi', payload.qi ?? 0);
    set('hud-qi-max', payload.maxQi ?? 0);
    set('hud-exp', payload.exp ?? 0);
    set('hud-exp-next', payload.expNext ?? 0);
    set('hud-gold', payload.gold ?? 0);
    set('hud-power', payload.power ?? 0);

    const pct = (v, max) => (max > 0 ? `${Math.max(0, Math.min(100, (v / max) * 100))}%` : '0%');
    this.root.querySelector('#hud-hp-bar').style.width = pct(payload.hp, payload.maxHp);
    this.root.querySelector('#hud-qi-bar').style.width = pct(payload.qi, payload.maxQi);
    this.root.querySelector('#hud-exp-bar').style.width = pct(payload.exp, payload.expNext);
    this.renderCharacter();
    if (newlyActive.length > 0) this.announceSetActivation(newlyActive);
  }

  announceSetActivation(entries) {
    const lines = entries.map((entry) => {
      const meta = setMetaOf(entry.setId, manifest);
      const name = meta?.name || entry.name || entry.setId;
      return `${esc(name)} ${Number(entry.required) || ''} 件 · ${esc(entry.desc || '')}`;
    });
    this.showBanner(`<span class="banner-tag">套装激活</span><span class="banner-text">${lines.join(' · ')}</span>`, 'set-banner');
    entries.forEach((entry) => {
      if (typeof this.onSetActivated === 'function') {
        try { this.onSetActivated({ ...entry }); } catch (err) { console.warn('[hud] 套装激活回调失败', err); }
      }
    });
  }

  showBanner(html, kind = '') {
    const banner = this.root.querySelector('#hud-banner');
    if (!banner) return;
    banner.innerHTML = html;
    banner.className = `show ${kind}`;
    if (this.bannerTimer) clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => {
      banner.className = kind;
      this.bannerTimer = null;
    }, 2600);
  }

  setName(name) {
    const el = this.root.querySelector('#hud-name');
    if (el) el.textContent = name || '无名侠客';
  }

  setInventory(inventory) {
    this.inventory = Array.isArray(inventory) ? inventory : [];
    this.equipment = this.inventory.filter(it => it && it.equipped);
    this.renderInventory();
    this.renderCharacter();
    this.notifyEquipmentChanged();
  }

  setEquipment(equipment, inventory) {
    if (Array.isArray(inventory)) this.inventory = inventory;
    if (Array.isArray(equipment)) {
      const ids = new Set(equipment.map(e => e.id));
      this.inventory = this.inventory.map(it => ({ ...it, equipped: ids.has(it.id) }));
      this.equipment = equipment;
    }
    this.renderInventory();
    this.renderCharacter();
    this.hideTooltip();
    this.notifyEquipmentChanged();
  }

  notifyEquipmentChanged() {
    if (typeof this.onEquipmentChanged === 'function') {
      try { this.onEquipmentChanged(this.equipment); } catch (err) { console.warn('[hud] 装备变化回调失败', err); }
    }
  }

  /** 仅测试用：把调试装备注入本地 HUD 展示（不改服务端存档） */
  debugInject(items) {
    const list = Array.isArray(items) ? items : [];
    const incoming = new Set(list.map(it => it.id));
    this.inventory = this.inventory.filter(it => it && !String(it.id).startsWith('dbg_') && !incoming.has(it.id));
    list.forEach((it) => {
      if (it) this.inventory.push({ ...it, equipped: !!it.equipped });
    });
    const bySlot = new Map();
    this.inventory.forEach((it) => {
      if (it.equipped) bySlot.set(it.slot, it);
    });
    this.inventory.forEach((it) => {
      if (it.equipped) it.equipped = bySlot.get(it.slot) === it;
    });
    this.equipment = this.inventory.filter(it => it && it.equipped);
    this.renderInventory();
    this.renderCharacter();
    this.hideTooltip();
    this.notifyEquipmentChanged();
    return this.equipment;
  }

  setOnline(n) {
    const el = this.root.querySelector('#online-count');
    if (el) el.textContent = n ?? 1;
  }

  setSaveStatus(text, color = '#7d8798') {
    const el = this.root.querySelector('#hud-save');
    if (!el) return;
    el.textContent = text;
    el.style.color = color;
  }

  toast(message) {
    const box = this.root.querySelector('#hud-toast');
    const item = document.createElement('div');
    item.className = 'toast';
    item.textContent = message;
    box.appendChild(item);
    setTimeout(() => item.remove(), 2600);
  }

  findItem(itemId) {
    return this.inventory.find(it => it && it.id === itemId)
      || this.equipment.find(it => it && it.id === itemId)
      || null;
  }

  renderRefineParticles(tier) {
    if (tier.tier === 'none') return '';
    const count = tier.tier === 'blue' ? 2 : tier.tier === 'gold' ? 3 : 4;
    let out = '<span class="refine-particles" aria-hidden="true">';
    for (let i = 0; i < count; i += 1) out += `<i class="refine-particle p${i + 1}"></i>`;
    out += '</span>';
    return out;
  }

  renderItemIcon(item, { particles = false } = {}) {
    const iconFrame = equipFrameOf(item, manifest);
    const qFrame = qualityFrameOf(item, manifest);
    const tier = refineTier(item.refineLevel);
    const refine = refineLabel(item);
    const badges = [];
    if (isExcellentItem(item, manifest)) {
      badges.push(spriteHtml(excellentBadgeFrame(manifest), { scale: 2, cls: 'overlay badge-excellent', attrs: 'data-role="excellent-badge"' }));
    }
    const crest = setCrestFrameOf(item, manifest);
    if (crest) {
      badges.push(spriteHtml(crest, { scale: 2, cls: 'overlay badge-set', attrs: 'data-role="set-crest"' }));
    }
    return `<div class="item-icon-wrap ${tier.className}" data-refine-tier="${tier.tier}" data-refine-level="${tier.level}" data-item-baseid="${esc(item.baseId || '')}">
      ${spriteHtml(iconFrame, { scale: 2, cls: 'overlay item-icon' })}
      ${qFrame ? spriteHtml(qFrame, { scale: 2, cls: 'overlay item-qframe' }) : ''}
      ${badges.join('')}
      ${refine ? `<span class="overlay refine-tag" data-role="refine-tag">${refine}</span>` : ''}
      ${particles ? this.renderRefineParticles(tier) : ''}
    </div>`;
  }

  renderInventory() {
    const grid = this.root.querySelector('#inv-grid');
    const count = this.root.querySelector('#inv-count');
    if (count) count.textContent = this.inventory.length;
    if (!grid) return;
    // 一次模板渲染 + 事件委托；200 格内不放粒子节点/动画
    grid.innerHTML = this.inventory.map((item) => {
      const color = itemNameColor(item, manifest);
      const name = displayItemName(item, manifest);
      return `<div class="inv-cell q-${esc(item.quality)}" data-testid="inv-item-${esc(item.id)}" data-item-id="${esc(item.id)}" data-item-quality="${esc(item.quality)}">
        ${this.renderItemIcon(item, { particles: false })}
        <span class="inv-name" style="color:${color}">${esc(name)}${item.equipped ? '·穿' : ''}</span>
      </div>`;
    }).join('');
  }

  renderSlotCell(slot) {
    const item = this.equipment.find(e => e && e.slot === slot);
    if (!item) {
      return `<div class="equip-slot empty" data-slot="${slot}" data-testid="equip-slot-${slot}">
        <div class="slot-empty-wrap">${spriteHtml(slotEmptyFrameOf(slot, manifest), { scale: 2, cls: 'slot-empty-icon' })}</div>
        <b>${SLOT_LABELS[slot] || slot}</b>
        <span class="slot-state">未穿戴</span>
      </div>`;
    }
    const color = itemNameColor(item, manifest);
    const name = displayItemName(item, manifest);
    return `<div class="equip-slot q-${esc(item.quality)}" data-slot="${slot}" data-testid="equip-slot-${slot}" data-item-id="${esc(item.id)}">
      ${this.renderItemIcon(item, { particles: true })}
      <b>${SLOT_LABELS[slot] || slot}</b>
      <span class="slot-name" style="color:${color}">${esc(name)}</span>
    </div>`;
  }

  renderSetProgress(progress) {
    return `<div class="set-head">
      ${spriteHtml(progress.frame, { scale: 2, cls: 'set-crest-inline' })}
      <b>${esc(progress.name)}</b>
      <span class="set-count" data-testid="set-count-${esc(progress.setId)}">${progress.count}/${progress.total} 件</span>
    </div>
    <div class="set-tiers" data-testid="set-tiers-${esc(progress.setId)}" data-count="${progress.count}">
      ${progress.tiers.map(t => `<div class="set-tier ${t.reached ? 'reached' : ''}" data-tier="${t.tier}" data-reached="${t.reached}"><b>${t.tier}件</b> ${esc(t.desc)}</div>`).join('')}
    </div>`;
  }

  renderCharacter() {
    const slotsEl = this.root.querySelector('#equip-slots');
    if (slotsEl) {
      slotsEl.innerHTML = SLOT_ORDER.map(slot => this.renderSlotCell(slot)).join('')
        + `<div class="paperdoll-center" aria-hidden="true"><span>侠客</span></div>`;
    }
    const statEl = this.root.querySelector('#stat-list');
    if (statEl && this.stats) {
      const s = this.stats.stats || {};
      const rows = [
        ['攻击', s.atk], ['魔攻', s.matk], ['物防', s.def], ['魔防', s.mdef],
        ['生命上限', s.maxHp], ['真气上限', s.maxQi], ['会心率', `${Math.round((s.critRate || 0) * 100)}%`],
        ['会心伤害', `${Math.round((s.critDmgMult || 0) * 100)}%`], ['减伤', `${Math.round((s.dmgReduce || 0) * 100)}%`],
        ['战力', this.stats.power],
      ];
      statEl.innerHTML = rows.map(([label, value]) => `<div><span>${label}</span> <b>${value ?? 0}</b></div>`).join('');
    }
    const setEl = this.root.querySelector('#set-progress');
    if (setEl) {
      const list = setProgressList(this.equipment, manifest);
      if (!list.length) {
        setEl.innerHTML = '<div class="set-empty">未穿戴套装</div>';
      } else {
        setEl.innerHTML = list.map(p => `<div class="set-block" data-testid="set-progress-${esc(p.setId)}" data-count="${p.count}">
          ${this.renderSetProgress(p)}
        </div>`).join('');
      }
    }
  }

  renderTooltipHtml(item) {
    const tier = refineTier(item.refineLevel);
    const color = itemNameColor(item, manifest);
    const name = displayItemName(item, manifest);
    const { normal, excellent: excellentAffixes } = splitAffixes(item);
    const refine = refineLabel(item);
    const setId = setIdOf(item);
    const progress = setId ? setProgress(this.equipment, setId, manifest) : null;
    const qLabel = qualityLabel(item.quality);
    const theme = excellentTheme(manifest);
    const isExcellent = isExcellentItem(item, manifest);

    const affixRows = (list, type) => {
      if (!list.length) return '<div class="affix-empty">无</div>';
      return list.map(entry => `<div class="affix-row ${type}" data-affix-key="${esc(entry.key || '')}">${esc(entry.text)}</div>`).join('');
    };

    return `<div class="tooltip-inner" style="--item-accent:${color}">
      <div class="tooltip-head">
        ${this.renderItemIcon(item, { particles: tier.tier !== 'none' })}
        <div class="tooltip-head-info">
          <div class="tooltip-name" data-testid="tooltip-name" style="color:${color}">${esc(name)}</div>
          <div class="tooltip-tags">
            ${refine ? `<span class="tooltip-refine ${tier.className}" data-testid="tooltip-refine">${refine}</span>` : ''}
            <span class="tooltip-quality q-${esc(item.quality)}" data-testid="tooltip-quality">${esc(qLabel)}</span>
            ${isExcellent ? `<span class="tooltip-excellent-tag" style="color:${theme.accentColor}">卓越</span>` : ''}
          </div>
          <div class="tooltip-power">战力 <b data-testid="tooltip-power">${itemPower(item)}</b></div>
        </div>
      </div>
      <div class="tooltip-base" data-testid="tooltip-base">
        <span>${esc(SLOT_LABELS[item.slot] || item.slot || '')}</span>
        ${item.weaponType ? `<span>类型 ${esc(item.weaponType)}</span>` : ''}
        <span>基础战力 ${itemBasePower(item)}</span>
      </div>
      <div class="tooltip-section" data-testid="tooltip-affixes-normal">
        <h5>普通词条</h5>
        ${affixRows(normal, 'normal')}
      </div>
      <div class="tooltip-section ${isExcellent ? 'excellent-zone' : ''}" data-testid="tooltip-affixes-excellent">
        <h5 style="${isExcellent ? `color:${theme.accentColor}` : ''}">卓越词条</h5>
        ${affixRows(excellentAffixes, 'excellent')}
      </div>
      ${progress ? `<div class="tooltip-section set-section" data-testid="tooltip-set">
        <div class="set-head">
          ${spriteHtml(progress.frame, { scale: 2, cls: 'set-crest-inline' })}
          <b>${esc(progress.name)}</b>
          <span class="set-count" data-testid="tooltip-set-count">${progress.count}/${progress.total} 件</span>
        </div>
        <div class="set-tiers" data-testid="tooltip-set-progress" data-count="${progress.count}">
          ${progress.tiers.map(t => `<div class="set-tier ${t.reached ? 'reached' : ''}" data-tier="${t.tier}" data-reached="${t.reached}"><b>${t.tier}件</b> ${esc(t.desc)}</div>`).join('')}
        </div>
      </div>` : ''}
    </div>`;
  }

  showTooltip(item, cell) {
    const tip = this.root.querySelector('#item-tooltip');
    if (!tip || !item) return;
    tip.innerHTML = this.renderTooltipHtml(item);
    tip.dataset.itemId = item.id;
    tip.classList.remove('hidden');
    this.tooltipItemId = item.id;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = cell.getBoundingClientRect();
    const width = tip.offsetWidth || 300;
    const height = tip.offsetHeight || 320;
    let left = rect.right + 12;
    if (left + width > vw - 8) left = rect.left - width - 12;
    if (left < 8) left = Math.max(8, Math.min(vw - width - 8, 8));
    let top = rect.top;
    if (top + height > vh - 8) top = vh - height - 8;
    if (top < 8) top = 8;
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
  }

  hideTooltip() {
    const tip = this.root.querySelector('#item-tooltip');
    if (tip) {
      tip.classList.add('hidden');
      tip.innerHTML = '';
      delete tip.dataset.itemId;
    }
    this.tooltipItemId = null;
  }

  async toggleEquip(itemId) {
    const item = this.inventory.find(it => it.id === itemId);
    if (!item) return;
    const event = item.equipped ? EVT.EQUIP_UNSET : EVT.EQUIP_SET;
    const ack = await this.net.request(event, { itemId });
    if (!ack || ack.ok === false || ack.error) {
      this.toast(ack?.reason === 'not_equipable' ? '该物品不可穿戴' : '操作失败');
      return;
    }
    this.setEquipment(ack.equipment, ack.inventory);
    this.toast(item.equipped ? `已卸下 ${item.name}` : `已穿戴 ${item.name}`);
  }
}
