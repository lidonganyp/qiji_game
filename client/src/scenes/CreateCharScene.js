/**
 * 角色创建场景 - 职业选择 + 元素选择 + 命名
 * 职业数据来自 config/data.js 的 CLASS_LIST / CLASS_BASE；昵称输入使用 DOM 覆盖层（支持中文 IME 与移动端软键盘）
 */
import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { game } from '../main.js';
import { SCREEN_W, SCREEN_H, COLORS } from '../config/constants.js';
import { CLASS_LIST, CLASS_BASE, ELEMENTS } from '../config/data.js';

const FONT_FAMILY = 'Microsoft YaHei, sans-serif';

/* 昵称长度上限与后端 display_name 口径一致 */
const NAME_MAX = 16;
const DEFAULT_NAME = '玄铁客';

/* 布局（设计坐标 750x1334） */
const GRID_X = 60;
const GRID_Y = 176;
const CARD_W = 300;
const CARD_H = 140;
const CARD_GAP_X = 20;
const CARD_GAP_Y = 16;

const ELEM_COLS = 4;
const ELEM_W = 145;
const ELEM_H = 80;
const ELEM_GAP = 12;
const ELEM_X = (SCREEN_W - (ELEM_W * ELEM_COLS + ELEM_GAP * (ELEM_COLS - 1))) / 2;
const ELEM_Y = 526;

const NAME_X = 60;
const NAME_Y = 750;
const NAME_W = SCREEN_W - 120;
const NAME_H = 60;

const BTN_W = 400;
const BTN_H = 65;
const BTN_Y = 860;
const TOAST_Y = 960;

/* 五维展示顺序与名称 */
const ATTR_LABELS = [
  ['str', '力量'], ['int', '智力'], ['agi', '敏捷'], ['vit', '体力'], ['spi', '精神'],
];

/* 元素配色（仅展示用；克制关系取自 data.js 的 ELEMENTS） */
const ELEMENT_COLORS = {
  fire: 0xff4422, ice: 0x44ccff, thunder: 0xffee44, wind: 0x88ffaa,
  dark: 0x9944cc, holy: 0xffdd88, earth: 0xcc9944, water: 0x4488ff,
};

export class CreateCharScene {
  constructor(app) {
    this.app = app;
    this.container = new Container();

    this._selectedClass = (CLASS_LIST[0] && CLASS_LIST[0].id) || 'sword';
    this._selectedElement = 'fire';
    this._defaultName = DEFAULT_NAME;
    this._guest = false;
    this._busy = false;
    this._leaving = false;
    this._disposed = false;

    this._classCards = [];
    this._elementCards = [];
    this._toastTimeout = null;
    this._toastContainer = null;

    // DOM 覆盖层（昵称输入框）
    this._domRoot = null;
    this._domItems = [];
    this._nameInput = null;
    this._onResize = null;

    // 回车确认创建；输入法组字期间的回车只用于上屏
    this._onNameKeydown = (e) => {
      if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
      e.preventDefault();
      this._handleConfirm();
    };
  }

  /* ===================== 生命周期 ===================== */

  async onEnter(params = {}) {
    this._guest = !!(params && params.guest);
    this._defaultName = game.state.get('displayName') || DEFAULT_NAME;

    this._buildBackground();
    this._buildHeader();

    // 已有角色数据（例如从游客存档进入）：不重复建角，直接进入游戏
    if (this._hasCharacter()) {
      this._showToast('已有角色数据，直接进入游戏', COLORS.GOLD);
      this._goto('main');
      return;
    }

    this._buildClassGrid();
    this._buildElementGrid();
    this._buildNameInput();
    this._buildConfirmButton();
    this._updateClassSelection();
    this._updateElementSelection();
  }

  onExit() {
    this._disposed = true;
    if (this._toastTimeout) {
      clearTimeout(this._toastTimeout);
      this._toastTimeout = null;
    }
    this._teardownDom();
  }

  /** 是否已有角色数据（存档已载入或已有进度） */
  _hasCharacter() {
    if (game.save.isReady()) return true;
    const level = game.state.get('level') || 1;
    const kills = game.state.get('totalKills') || 0;
    return level > 1 || kills > 0;
  }

  /* ===================== 背景与标题 ===================== */

  _buildBackground() {
    const bg = new Graphics();
    bg.beginFill(COLORS.BG_DARK);
    bg.drawRect(0, 0, SCREEN_W, SCREEN_H);
    bg.endFill();
    this.container.addChild(bg);

    // 顶部装饰光晕
    const glow = new Graphics();
    glow.beginFill(0x1a1a3a, 0.3);
    glow.drawEllipse(SCREEN_W / 2, 100, 320, 160);
    glow.endFill();
    this.container.addChild(glow);
  }

  _buildHeader() {
    const title = new Text('创建角色', new TextStyle({
      fontFamily: 'Microsoft YaHei, SimHei, sans-serif',
      fontSize: 44,
      fontWeight: 'bold',
      fill: ['#ffc832', '#ffec80'],
      fillGradientStops: [0, 1],
      dropShadow: true,
      dropShadowColor: '#aa7700',
      dropShadowBlur: 12,
      dropShadowDistance: 0,
      letterSpacing: 6,
    }));
    title.anchor.set(0.5, 0);
    title.x = SCREEN_W / 2;
    title.y = 50;
    this.container.addChild(title);

    // 分割线
    const line = new Graphics();
    line.lineStyle(1, COLORS.GOLD, 0.25);
    line.moveTo(SCREEN_W / 2 - 120, 108);
    line.lineTo(SCREEN_W / 2 + 120, 108);
    this.container.addChild(line);

    if (this._guest) {
      const tag = new Text('游客试玩 · 进度仅保存在本机', {
        fontFamily: FONT_FAMILY,
        fontSize: 15,
        fill: '#66e0a0',
      });
      tag.anchor.set(0.5, 0);
      tag.x = SCREEN_W / 2;
      tag.y = 116;
      this.container.addChild(tag);
    }
  }

  /* ===================== 职业卡片 ===================== */

  _buildClassGrid() {
    const label = new Text('选择职业', {
      fontFamily: FONT_FAMILY,
      fontSize: 22,
      fontWeight: 'bold',
      fill: '#ffffff',
    });
    label.x = GRID_X;
    label.y = 142;
    this.container.addChild(label);

    CLASS_LIST.forEach((cls, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = GRID_X + col * (CARD_W + CARD_GAP_X);
      const y = GRID_Y + row * (CARD_H + CARD_GAP_Y);
      this._classCards.push(this._createClassCard(x, y, CARD_W, CARD_H, cls));
    });
  }

  _createClassCard(x, y, w, h, cls) {
    const cfg = CLASS_BASE[cls.id] || {};
    const attrs = cfg.attrs || {};

    const group = new Container();
    group.x = x;
    group.y = y;
    this.container.addChild(group);

    // 背景面板
    const bg = new Graphics();
    group.addChild(bg);

    // 职业图标
    const icon = new Text(cls.icon || '?', { fontSize: 38 });
    icon.x = 18;
    icon.y = 14;
    group.addChild(icon);

    // 职业名称
    const name = new Text(cls.name || cls.id, {
      fontFamily: FONT_FAMILY,
      fontSize: 26,
      fontWeight: 'bold',
      fill: '#ffffff',
    });
    name.x = 72;
    name.y = 16;
    group.addChild(name);

    // 初始五维
    const attrText = new Text(
      ATTR_LABELS.map(([key, label]) => `${label}${attrs[key] || 0}`).join(' '),
      { fontFamily: FONT_FAMILY, fontSize: 14, fill: '#aaaacc' }
    );
    attrText.x = 18;
    attrText.y = 70;
    group.addChild(attrText);

    // 初始生命 / 真气
    const statText = new Text(`生命 ${cfg.hp || 0}   真气 ${cfg.qi || 0}`, {
      fontFamily: FONT_FAMILY,
      fontSize: 14,
      fill: '#88ccaa',
    });
    statText.x = 18;
    statText.y = 100;
    group.addChild(statText);

    group._clsId = cls.id;
    group._bg = bg;
    group._w = w;
    group._h = h;

    group.eventMode = 'static';
    group.cursor = 'pointer';
    group.on('pointerdown', () => {
      this._selectedClass = cls.id;
      this._updateClassSelection();
    });

    return group;
  }

  _updateClassSelection() {
    for (const card of this._classCards) {
      const selected = card._clsId === this._selectedClass;
      card._bg.clear();
      if (selected) {
        card._bg.lineStyle(3, COLORS.GOLD, 1);
        card._bg.beginFill(COLORS.BG_CARD, 0.95);
        card._bg.drawRoundedRect(0, 0, card._w, card._h, 14);
        card._bg.endFill();
        // 金光晕
        card._bg.beginFill(COLORS.GOLD, 0.06);
        card._bg.drawRoundedRect(0, 0, card._w, card._h, 14);
        card._bg.endFill();
      } else {
        card._bg.lineStyle(2, 0x333355, 0.5);
        card._bg.beginFill(COLORS.BG_CARD, 0.9);
        card._bg.drawRoundedRect(0, 0, card._w, card._h, 14);
        card._bg.endFill();
      }
    }
  }

  /* ===================== 元素选择 ===================== */

  _buildElementGrid() {
    const label = new Text('选择元素', {
      fontFamily: FONT_FAMILY,
      fontSize: 22,
      fontWeight: 'bold',
      fill: '#ffffff',
    });
    label.x = GRID_X;
    label.y = 492;
    this.container.addChild(label);

    // 克制提示
    const hint = new Text('（元素间存在克制关系）', {
      fontFamily: FONT_FAMILY,
      fontSize: 14,
      fill: '#777799',
    });
    hint.x = GRID_X + 116;
    hint.y = 496;
    this.container.addChild(hint);

    Object.entries(ELEMENTS).forEach(([id, el], i) => {
      const col = i % ELEM_COLS;
      const row = Math.floor(i / ELEM_COLS);
      const x = ELEM_X + col * (ELEM_W + ELEM_GAP);
      const y = ELEM_Y + row * (ELEM_H + ELEM_GAP);
      this._elementCards.push(this._createElementCard(x, y, ELEM_W, ELEM_H, id, el));
    });
  }

  _createElementCard(x, y, w, h, id, el) {
    const color = ELEMENT_COLORS[id] || COLORS.GOLD;

    const group = new Container();
    group.x = x;
    group.y = y;
    this.container.addChild(group);

    const bg = new Graphics();
    group.addChild(bg);

    // 图标 + 名称
    const icon = new Text(el.icon || '?', { fontSize: 28 });
    icon.x = 12;
    icon.y = 10;
    group.addChild(icon);

    const name = new Text(el.name || id, {
      fontFamily: FONT_FAMILY,
      fontSize: 22,
      fontWeight: 'bold',
      fill: '#' + color.toString(16).padStart(6, '0'),
    });
    name.x = 52;
    name.y = 12;
    group.addChild(name);

    // 克制关系（数据来自 data.js 的 ELEMENTS.strong / weak）
    const strong = ELEMENTS[el.strong];
    const weak = ELEMENTS[el.weak];
    if (strong) {
      const txt = new Text(`克 ${strong.name}`, {
        fontFamily: FONT_FAMILY,
        fontSize: 13,
        fill: '#66cc88',
      });
      txt.x = 12;
      txt.y = 50;
      group.addChild(txt);
    }
    if (weak) {
      const txt = new Text(`弱 ${weak.name}`, {
        fontFamily: FONT_FAMILY,
        fontSize: 13,
        fill: '#cc6666',
      });
      txt.x = 80;
      txt.y = 50;
      group.addChild(txt);
    }

    group._elId = id;
    group._elColor = color;
    group._bg = bg;
    group._w = w;
    group._h = h;

    group.eventMode = 'static';
    group.cursor = 'pointer';
    group.on('pointerdown', () => {
      this._selectedElement = id;
      this._updateElementSelection();
    });

    return group;
  }

  _updateElementSelection() {
    for (const card of this._elementCards) {
      const selected = card._elId === this._selectedElement;
      card._bg.clear();
      if (selected) {
        card._bg.lineStyle(3, card._elColor, 1);
        card._bg.beginFill(COLORS.BG_CARD, 0.95);
        card._bg.drawRoundedRect(0, 0, card._w, card._h, 10);
        card._bg.endFill();
        // 元素色晕
        card._bg.beginFill(card._elColor, 0.08);
        card._bg.drawRoundedRect(0, 0, card._w, card._h, 10);
        card._bg.endFill();
      } else {
        card._bg.lineStyle(2, 0x333355, 0.4);
        card._bg.beginFill(COLORS.BG_CARD, 0.85);
        card._bg.drawRoundedRect(0, 0, card._w, card._h, 10);
        card._bg.endFill();
      }
    }
  }

  /* ===================== 昵称输入（DOM 覆盖层） ===================== */

  _buildNameInput() {
    const label = new Text('角色名', {
      fontFamily: FONT_FAMILY,
      fontSize: 22,
      fontWeight: 'bold',
      fill: '#ffffff',
    });
    label.x = NAME_X;
    label.y = 716;
    this.container.addChild(label);

    const hint = new Text(`留空则使用默认名「${this._defaultName}」`, {
      fontFamily: FONT_FAMILY,
      fontSize: 14,
      fill: '#777799',
    });
    hint.x = NAME_X + 88;
    hint.y = 721;
    this.container.addChild(hint);

    const root = document.createElement('div');
    root.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:20;pointer-events:none;';
    document.body.appendChild(root);
    this._domRoot = root;

    const el = document.createElement('input');
    el.type = 'text';
    el.name = 'displayName';
    el.placeholder = this._defaultName;
    el.maxLength = NAME_MAX;
    el.autocomplete = 'off';
    el.spellcheck = false;
    el.setAttribute('autocapitalize', 'off');
    el.setAttribute('autocorrect', 'off');
    el.setAttribute('enterkeyhint', 'go');
    el.style.cssText = [
      'position:absolute',
      'pointer-events:auto',
      'margin:0',
      'box-sizing:border-box',
      'border-style:solid',
      'border-color:#333355',
      'background:rgba(17,17,40,0.88)',
      'color:#e8e8f8',
      'font-family:"Microsoft YaHei",sans-serif',
      'outline:none',
      '-webkit-user-select:text',
      'user-select:text',
      'touch-action:manipulation',
    ].join(';');
    el.addEventListener('keydown', this._onNameKeydown);
    el.addEventListener('focus', () => { el.style.borderColor = '#ffc832'; });
    el.addEventListener('blur', () => { el.style.borderColor = '#333355'; });
    root.appendChild(el);
    this._nameInput = el;

    this._domItems.push({
      el,
      x: NAME_X, y: NAME_Y, w: NAME_W, h: NAME_H,
      fontSize: 22,
      minFont: 16, // 低于 16px 会触发 iOS 聚焦自动放大
      radius: 12,
      border: 2,
      padX: 20,
    });

    this._onResize = () => this._layoutDom();
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onResize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', this._onResize);
    this._layoutDom();
  }

  /** 按 canvas 实际显示区域（object-fit: contain 后的内容区）换算输入框的像素位置 */
  _layoutDom() {
    if (!this._domRoot || this._disposed) return;
    const canvas = this.app.view;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const scale = Math.min(rect.width / SCREEN_W, rect.height / SCREEN_H);
    const originX = rect.left + (rect.width - SCREEN_W * scale) / 2;
    const originY = rect.top + (rect.height - SCREEN_H * scale) / 2;

    for (const it of this._domItems) {
      const s = it.el.style;
      s.left = (originX + it.x * scale) + 'px';
      s.top = (originY + it.y * scale) + 'px';
      s.width = (it.w * scale) + 'px';
      s.height = (it.h * scale) + 'px';
      s.fontSize = Math.max(it.minFont || 12, Math.round(it.fontSize * scale)) + 'px';
      if (it.radius) s.borderRadius = Math.round(it.radius * scale) + 'px';
      if (it.border) s.borderWidth = Math.max(1, Math.round(it.border * scale)) + 'px';
      if (it.padX) s.padding = '0 ' + Math.round(it.padX * scale) + 'px';
    }
  }

  _teardownDom() {
    if (this._onResize) {
      window.removeEventListener('resize', this._onResize);
      window.removeEventListener('orientationchange', this._onResize);
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', this._onResize);
      this._onResize = null;
    }
    if (this._domRoot) {
      // 先失焦收起软键盘，再移除节点（输入框上的监听随节点一起释放）
      const active = document.activeElement;
      if (active && this._domRoot.contains(active)) active.blur();
      this._domRoot.remove();
      this._domRoot = null;
    }
    this._domItems = [];
    this._nameInput = null;
  }

  /* ===================== 确认按钮 ===================== */

  _buildConfirmButton() {
    const btnX = (SCREEN_W - BTN_W) / 2;

    const group = new Container();
    group.x = btnX;
    group.y = BTN_Y;
    this.container.addChild(group);

    const bg = new Graphics();
    bg.lineStyle(2, COLORS.GOLD, 0.9);
    bg.beginFill(0x332200, 0.95);
    bg.drawRoundedRect(0, 0, BTN_W, BTN_H, 16);
    bg.endFill();
    group.addChild(bg);

    const text = new Text('开始冒险', {
      fontFamily: FONT_FAMILY,
      fontSize: 28,
      fontWeight: 'bold',
      fill: '#ffc832',
      letterSpacing: 6,
    });
    text.anchor.set(0.5, 0.5);
    text.x = BTN_W / 2;
    text.y = BTN_H / 2;
    group.addChild(text);

    group.eventMode = 'static';
    group.cursor = 'pointer';
    group.on('pointerdown', () => {
      bg.tint = 0xaaaaaa;
    });
    group.on('pointerup', () => {
      bg.tint = 0xffffff;
      this._handleConfirm();
    });
    group.on('pointerupoutside', () => {
      bg.tint = 0xffffff;
    });
  }

  /* ===================== 确认创建 ===================== */

  async _handleConfirm() {
    if (this._busy || this._leaving) return;

    const name = ((this._nameInput && this._nameInput.value) || '').trim() || this._defaultName;
    if (name.length > NAME_MAX) {
      this._showToast(`角色名不能超过${NAME_MAX}个字符`, COLORS.RED);
      return;
    }
    if (!CLASS_BASE[this._selectedClass]) {
      this._showToast('请选择职业', COLORS.RED);
      return;
    }

    this._busy = true;
    try {
      game.state.setDisplayName(name);
      game.state.set('element', this._selectedElement);
      game.state.applyClass(this._selectedClass);
      if (this._guest) game.state.setGuest(true);
      else {
        // 昵称同步到服务端 users.display_name（失败不阻塞建角）
        const token = game.state.getAuthToken();
        if (token) {
          fetch('/api/profile', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
            body: JSON.stringify({ displayName: name }),
          }).catch(() => {});
        }
      }

      game.save.markReady();
      const result = await game.save.save();
      if (result && !result.ok && !result.skipped) {
        // 存档失败要可见（游客只写本地，账号会同步服务端）
        this._showToast('存档失败：' + (result.error || '未知错误'), COLORS.RED);
        await this._delay(900);
      }
      this._goto('main');
    } catch (err) {
      console.error('[CreateCharScene] 创建角色失败：', err);
      this._showToast('创建角色失败：' + (err && err.message ? err.message : '未知错误'), COLORS.RED);
    } finally {
      if (!this._leaving) this._busy = false;
    }
  }

  /* ===================== 工具 ===================== */

  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /** 切换场景（场景管理器处于过渡动画时会忽略请求，这里重试直到生效） */
  async _goto(name, params) {
    this._leaving = true;
    for (let i = 0; i < 20 && !this._disposed; i++) {
      await game.scene.goto(name, params);
      if (game.scene.getCurrentName() === name) return;
      await this._delay(100);
    }
  }

  /* ===================== Toast ===================== */

  _showToast(msg, color) {
    if (this._toastContainer) {
      this.container.removeChild(this._toastContainer);
      this._toastContainer.destroy({ children: true });
      this._toastContainer = null;
    }
    if (this._toastTimeout) clearTimeout(this._toastTimeout);

    const hexColor = typeof color === 'number' ? color : COLORS.WHITE;
    const toast = new Container();
    const text = new Text(msg, {
      fontFamily: FONT_FAMILY,
      fontSize: 18,
      fill: hexColor,
    });
    text.anchor.set(0.5, 0.5);

    const w = Math.min(SCREEN_W - 40, text.width + 60);
    const h = 46;
    const bg = new Graphics();
    bg.beginFill(0x111128, 0.94);
    bg.lineStyle(1, hexColor, 0.6);
    bg.drawRoundedRect(-w / 2, -h / 2, w, h, 10);
    bg.endFill();
    toast.addChild(bg);
    toast.addChild(text);

    toast.position.set(SCREEN_W / 2, TOAST_Y);
    toast.alpha = 0;

    this.container.addChild(toast);
    this._toastContainer = toast;

    const start = Date.now();
    const fadeIn = () => {
      if (this._disposed) return;
      toast.alpha = Math.min((Date.now() - start) / 200, 1);
      if (toast.alpha < 1) requestAnimationFrame(fadeIn);
    };
    fadeIn();

    this._toastTimeout = setTimeout(() => {
      const fadeStart = Date.now();
      const fadeOut = () => {
        if (this._disposed) return;
        const t = Math.min((Date.now() - fadeStart) / 300, 1);
        toast.alpha = 1 - t;
        if (t < 1) {
          requestAnimationFrame(fadeOut);
        } else if (this._toastContainer === toast) {
          this.container.removeChild(toast);
          toast.destroy({ children: true });
          this._toastContainer = null;
        }
      };
      fadeOut();
    }, 2200);
  }
}
