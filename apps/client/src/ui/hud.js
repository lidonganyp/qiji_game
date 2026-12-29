import { EVT } from '@qiji/shared/protocol';
import { SLOT_LABELS, QUALITY } from '@qiji/shared/config/constants.js';

const SLOT_ORDER = ['weapon', 'armor', 'helmet', 'gloves', 'boots', 'leggings', 'ring', 'necklace'];
const QUALITY_LABEL = {
  white: '白', green: '绿', blue: '蓝', purple: '紫', orange: '橙',
};

/**
 * DOM HUD / 面板（纯展示 + 发意图事件，不计算数值）。
 * 世界层元素（名牌/血条/伤害数字）在 UIScene（Phaser）里。
 */
export class Hud {
  constructor({ net }) {
    this.net = net;
    this.uiRoot = document.getElementById('ui-root');
    this.visible = false;
    this.inventory = [];
    this.equipment = [];
    this.stats = null;
    this.build();
    this.bindKeys();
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
      <div id="hud-toast" data-testid="hud-toast"></div>
      <div id="hud-hint">WASD / 点击地面移动 · 点击怪物或空格攻击 · I 背包 · C 角色 · Esc 关闭</div>

      <div class="panel" id="panel-inventory" data-testid="panel-inventory">
        <h3><span>背包（<b id="inv-count" data-testid="inv-count">0</b>/200）</span><button data-close="inventory">关闭</button></h3>
        <div class="inv-grid" id="inv-grid"></div>
      </div>
      <div class="panel" id="panel-character" data-testid="panel-character">
        <h3><span>角色属性</span><button data-close="character">关闭</button></h3>
        <div class="equip-slots" id="equip-slots"></div>
        <div class="stat-list" id="stat-list"></div>
      </div>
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
  }

  bindKeys() {
    window.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.key === 'i' || e.key === 'I') this.togglePanel('inventory');
      else if (e.key === 'c' || e.key === 'C') this.togglePanel('character');
      else if (e.key === 'Escape') this.closePanels();
    });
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
    if (!open) panel.classList.add('open');
  }

  closePanels() {
    this.root.querySelectorAll('.panel').forEach(p => p.classList.remove('open'));
  }

  updateStats(payload) {
    if (!payload) return;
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

  renderInventory() {
    const grid = this.root.querySelector('#inv-grid');
    const count = this.root.querySelector('#inv-count');
    if (count) count.textContent = this.inventory.length;
    if (!grid) return;
    // 一次模板渲染 + 事件委托
    grid.innerHTML = this.inventory.map(item => {
      const q = QUALITY[item.quality]?.label || QUALITY_LABEL[item.quality] || item.quality;
      return `<div class="inv-cell q-${item.quality}" data-testid="inv-item-${item.id}" data-item-id="${item.id}" title="${item.name}（${q}）${item.equipped ? ' · 已穿戴' : ''}">
        <span>${item.icon || '◆'}</span>
        <span style="font-size:9px;text-align:center;line-height:1.1">${item.name}${item.equipped ? '·穿' : ''}</span>
      </div>`;
    }).join('');
  }

  renderCharacter() {
    const slotsEl = this.root.querySelector('#equip-slots');
    if (slotsEl) {
      slotsEl.innerHTML = SLOT_ORDER.map(slot => {
        const item = this.equipment.find(e => e.slot === slot);
        if (!item) return `<div class="equip-slot" data-testid="equip-slot-${slot}"><b>${SLOT_LABELS[slot] || slot}</b><span style="color:#5c667a">未穿戴</span></div>`;
        return `<div class="equip-slot q-${item.quality}" data-testid="equip-slot-${slot}" data-item-id="${item.id}" title="点击卸下">
          <b>${SLOT_LABELS[slot] || slot}</b>
          <span>${item.name}</span>
        </div>`;
      }).join('');
    }
    const statEl = this.root.querySelector('#stat-list');
    if (!statEl || !this.stats) return;
    const s = this.stats.stats || {};
    const rows = [
      ['攻击', s.atk], ['魔攻', s.matk], ['物防', s.def], ['魔防', s.mdef],
      ['生命上限', s.maxHp], ['真气上限', s.maxQi], ['会心率', `${Math.round((s.critRate || 0) * 100)}%`],
      ['会心伤害', `${Math.round((s.critDmgMult || 0) * 100)}%`], ['减伤', `${Math.round((s.dmgReduce || 0) * 100)}%`],
      ['战力', this.stats.power],
    ];
    statEl.innerHTML = rows.map(([label, value]) => `<div><span>${label}</span> <b>${value ?? 0}</b></div>`).join('');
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
