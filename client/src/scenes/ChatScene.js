/**
 * 聊天场景 - 玄铁战纪
 * 历史消息（可滚动）+ 发送输入框（DOM <input> 覆盖层，支持中文输入法与移动端软键盘）+ 实时消息
 * 画布 750x1334 竖屏
 */
import { Container, Graphics, Text } from 'pixi.js';
import { game } from '../main.js';
import { COLORS, FONT, SCREEN_W, SCREEN_H } from '../config/constants.js';
import {
  createTopBar,
  createBottomNav,
  createCard,
  createButton,
  createScrollView,
  createToast,
} from '../display/UIComponents.js';

/* ================================================================
   布局常量
   ================================================================ */
const TOP_BAR_H = 80;
const BOTTOM_NAV_H = 90;
const INPUT_BAR_H = 96;
const INPUT_BAR_Y = SCREEN_H - BOTTOM_NAV_H - INPUT_BAR_H;
const LIST_Y = TOP_BAR_H;
const LIST_H = INPUT_BAR_Y - LIST_Y;

const ROW_X = 20;
const ROW_W = SCREEN_W - ROW_X * 2;
const ROW_GAP = 10;
const ROW_PAD_X = 14;

const INPUT_X = 20;
const INPUT_Y = INPUT_BAR_Y + 30;
const INPUT_H = 56;
const SEND_W = 128;
const SEND_H = 56;
const SEND_X = SCREEN_W - 20 - SEND_W;
const INPUT_W = SEND_X - 12 - INPUT_X;

const MAX_LEN = 50;
const COOLDOWN_MS = 3000;
const HISTORY_LIMIT = 30;

/** 消息时间（服务端 created_at 为 UTC：ISO 串或 SQLite "YYYY-MM-DD HH:MM:SS"） */
function formatTime(raw) {
  if (!raw) return '';
  let str = String(raw);
  if (!str.includes('T') && !str.endsWith('Z')) {
    str = str.replace(' ', 'T') + 'Z';
  }
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/* ================================================================
   ChatScene
   ================================================================ */
export class ChatScene {
  constructor(app) {
    this.app = app;
    this.container = new Container();
    this._listeners = [];

    this._exited = false;
    this._scroll = null;
    this._listInner = null;
    this._cursorY = 12;
    this._seenIds = new Set();
    this._statusText = null;
    this._counterText = null;

    // DOM 输入框
    this._input = null;
    this._onKeyDown = null;
    this._onInput = null;
    this._onFocus = null;
    this._onBlur = null;
    this._layoutHandler = null;

    // 发送状态
    this._sending = false;
    this._lastSendAt = 0;
    this._unsubChat = null;
  }

  /* ===================== 生命周期 ===================== */

  async onEnter() {
    this._buildBackground();
    this._buildTopBar();
    this._buildList();
    this._buildInputBar();
    this._buildBottomNav();

    // 实时消息（返回取消函数，onExit 必须调用）
    this._unsubChat = game.events.on('chat:message', msg => {
      if (this._exited) return;
      this._appendMessage(msg);
    });

    if (this._canChat()) {
      this._buildDomInput();
      this._loadHistory();
    } else {
      this._setStatus('登录后可与全服玩家聊天');
    }
  }

  onExit() {
    this._exited = true;

    if (this._unsubChat) {
      this._unsubChat();
      this._unsubChat = null;
    }
    this._listeners.forEach(fn => { if (typeof fn === 'function') fn(); });
    this._listeners = [];

    if (this._layoutHandler) {
      window.removeEventListener('resize', this._layoutHandler);
      window.removeEventListener('orientationchange', this._layoutHandler);
      this._layoutHandler = null;
    }
    this._removeDomInput();
  }

  /* ===================== 背景 / 顶栏 / 底栏 ===================== */

  _buildBackground() {
    const bg = new Graphics();
    bg.beginFill(COLORS.BG_DARK);
    bg.drawRect(0, 0, SCREEN_W, SCREEN_H);
    bg.endFill();
    this.container.addChild(bg);
  }

  _buildTopBar() {
    const topBar = createTopBar('聊天', true);
    topBar.onBack(() => game.scene.back());
    this.container.addChild(topBar.container);
  }

  _buildBottomNav() {
    const nav = createBottomNav('chat');
    nav.onTabChange(tab => {
      const map = { home: 'main', forge: 'forge', equip: 'equip', rank: 'social', daily: 'daily' };
      const target = map[tab];
      if (target && target !== 'chat') game.scene.goto(target);
    });
    this.container.addChild(nav.container);
  }

  /** 游客或无 token 时不可聊天 */
  _canChat() {
    return !game.state.isGuest() && !!game.state.getAuthToken();
  }

  /* ===================== 消息列表 ===================== */

  _buildList() {
    // createScrollView 返回 { container, content, scrollTo }，scrollTo 在返回对象上
    const scroll = createScrollView(SCREEN_W, LIST_H);
    scroll.container.position.set(0, LIST_Y);
    this._scroll = scroll;

    const inner = new Container();
    inner.x = ROW_X;
    scroll.content.addChild(inner);
    this._listInner = inner;

    this.container.addChild(scroll.container);

    if (this._canChat()) {
      this._setStatus('加载中…');
    }
  }

  _setStatus(text) {
    if (this._statusText) {
      if (this._statusText.parent) this._statusText.parent.removeChild(this._statusText);
      this._statusText.destroy();
      this._statusText = null;
    }
    if (!text || !this._listInner) return;

    const t = new Text(text, {
      ...FONT.BODY,
      fontSize: 15,
      fill: '#666666',
    });
    t.anchor.set(0.5, 0);
    t.position.set(ROW_W / 2, 40);
    this._listInner.addChild(t);
    this._statusText = t;
  }

  _isSelf(msg) {
    const myName = game.state.get('displayName');
    return !!myName && (msg.display_name === myName || msg.username === myName);
  }

  _createMessageRow(msg) {
    const row = new Container();
    const name = msg.display_name || msg.username || '无名氏';
    const time = formatTime(msg.created_at);

    const header = new Text(time ? `${name}　${time}` : name, {
      ...FONT.SMALL,
      fontSize: 13,
      fill: this._isSelf(msg) ? '#ffc832' : '#44ffff',
      fontWeight: 'bold',
    });
    header.position.set(ROW_PAD_X, 8);
    row.addChild(header);

    // breakWords：中文无空格，必须允许词内换行
    const body = new Text(msg.message || '', {
      ...FONT.BODY,
      fontSize: 16,
      fill: '#ffffff',
      wordWrap: true,
      breakWords: true,
      wordWrapWidth: ROW_W - ROW_PAD_X * 2,
      lineHeight: 24,
    });
    body.position.set(ROW_PAD_X, 30);
    row.addChild(body);

    const rowH = 30 + body.height + 10;
    row.addChildAt(createCard(0, 0, ROW_W, rowH), 0);
    row._h = rowH;

    return row;
  }

  /** 追加一条消息（按 id 去重，避免 POST 响应与 Socket 广播重复） */
  _appendMessage(msg, scroll = true) {
    if (this._exited || !msg || msg.id == null || !this._listInner) return;
    if (this._seenIds.has(msg.id)) return;
    this._seenIds.add(msg.id);

    this._setStatus(null);

    const row = this._createMessageRow(msg);
    row.position.set(0, this._cursorY);
    this._listInner.addChild(row);
    this._cursorY += row._h + ROW_GAP;

    if (scroll) this._scrollToBottom();
  }

  _scrollToBottom() {
    if (this._scroll) this._scroll.scrollTo(-1e9, false);
  }

  /* ===================== 输入栏 ===================== */

  _buildInputBar() {
    const bar = new Container();
    bar.position.set(0, INPUT_BAR_Y);

    const bg = new Graphics();
    bg.beginFill(COLORS.BG_PANEL, 0.95);
    bg.lineStyle(1, COLORS.GOLD, 0.2);
    bg.drawRect(0, 0, SCREEN_W, INPUT_BAR_H);
    bg.endFill();
    bar.addChild(bg);

    if (!this._canChat()) {
      const notice = new Text('游客模式无法聊天', {
        ...FONT.SUBTITLE,
        fontSize: 18,
        fill: '#ff8844',
        fontWeight: 'bold',
      });
      notice.anchor.set(0.5);
      notice.position.set(SCREEN_W / 2, INPUT_BAR_H / 2);
      bar.addChild(notice);
      this.container.addChild(bar);
      return;
    }

    const tip = new Text(`回车发送　每 ${COOLDOWN_MS / 1000} 秒 1 条`, {
      ...FONT.SMALL,
      fontSize: 12,
      fill: '#666666',
    });
    tip.position.set(INPUT_X, 8);
    bar.addChild(tip);

    this._counterText = new Text(`0/${MAX_LEN}`, {
      ...FONT.SMALL,
      fontSize: 12,
      fill: '#888888',
    });
    this._counterText.anchor.set(1, 0);
    this._counterText.position.set(SCREEN_W - 20, 8);
    bar.addChild(this._counterText);

    const sendBtn = createButton('发送', SEND_W, SEND_H, {
      bg: 0x332200,
      border: COLORS.GOLD,
      textColor: '#ffc832',
      fontSize: 20,
    });
    sendBtn.container.position.set(SEND_X, 30);
    sendBtn.onClick(() => this._send());
    bar.addChild(sendBtn.container);

    this.container.addChild(bar);
  }

  /* ===================== DOM 输入框覆盖层 ===================== */

  _buildDomInput() {
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = '说点什么…';
    input.autocomplete = 'off';
    input.setAttribute('enterkeyhint', 'send');

    const style = input.style;
    style.position = 'fixed';
    style.zIndex = '10';
    style.margin = '0';
    style.padding = '0 14px';
    style.border = '1px solid #333355';
    style.borderRadius = '10px';
    style.background = 'rgba(17, 17, 40, 0.92)';
    style.color = '#ffffff';
    style.outline = 'none';
    style.boxSizing = 'border-box';
    style.fontFamily = 'Microsoft YaHei, sans-serif';
    // body 上是 user-select:none / touch-action:none，输入框需要覆盖
    style.userSelect = 'text';
    style.setProperty('-webkit-user-select', 'text');
    style.touchAction = 'manipulation';

    this._onKeyDown = (e) => {
      // 中文输入法组字期间的回车用于确认候选词，不能发送
      if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        this._send();
      }
    };
    this._onInput = () => this._updateCounter();
    this._onFocus = () => { input.style.borderColor = '#ffc832'; };
    this._onBlur = () => { input.style.borderColor = '#333355'; };

    input.addEventListener('keydown', this._onKeyDown);
    input.addEventListener('input', this._onInput);
    input.addEventListener('focus', this._onFocus);
    input.addEventListener('blur', this._onBlur);

    document.body.appendChild(input);
    this._input = input;

    this._layoutHandler = () => this._layoutInput();
    window.addEventListener('resize', this._layoutHandler);
    window.addEventListener('orientationchange', this._layoutHandler);

    this._layoutInput();
  }

  /**
   * 把 DOM 输入框对齐到画布坐标：
   * canvas 使用 CSS max-width/max-height + object-fit:contain，
   * 实际绘制区域可能比元素盒更小（留边），需按 contain 规则换算
   */
  _layoutInput() {
    const input = this._input;
    const view = this.app?.view;
    if (!input || !view || typeof view.getBoundingClientRect !== 'function') return;

    const rect = view.getBoundingClientRect();
    const scale = Math.min(rect.width / SCREEN_W, rect.height / SCREEN_H);
    if (!Number.isFinite(scale) || scale <= 0) return;

    const contentW = SCREEN_W * scale;
    const contentH = SCREEN_H * scale;
    const left = rect.left + (rect.width - contentW) / 2;
    const top = rect.top + (rect.height - contentH) / 2;

    input.style.left = `${left + INPUT_X * scale}px`;
    input.style.top = `${top + INPUT_Y * scale}px`;
    input.style.width = `${INPUT_W * scale}px`;
    input.style.height = `${INPUT_H * scale}px`;
    // 字号不低于 16px，避免移动端聚焦时自动放大页面
    input.style.fontSize = `${Math.max(16, 20 * scale)}px`;
  }

  _removeDomInput() {
    const input = this._input;
    if (!input) return;

    if (this._onKeyDown) input.removeEventListener('keydown', this._onKeyDown);
    if (this._onInput) input.removeEventListener('input', this._onInput);
    if (this._onFocus) input.removeEventListener('focus', this._onFocus);
    if (this._onBlur) input.removeEventListener('blur', this._onBlur);

    try { input.blur(); } catch (e) { /* 忽略 */ }
    if (input.parentNode) input.parentNode.removeChild(input);

    this._input = null;
    this._onKeyDown = null;
    this._onInput = null;
    this._onFocus = null;
    this._onBlur = null;
  }

  _updateCounter() {
    if (!this._counterText || !this._input) return;
    const len = this._input.value.length;
    this._counterText.text = `${len}/${MAX_LEN}`;
    this._counterText.style.fill = len > MAX_LEN ? '#ff6666' : '#888888';
  }

  /* ===================== 历史消息 / 发送 ===================== */

  async _loadHistory() {
    const token = game.state.getAuthToken();
    if (!token) return;

    try {
      const resp = await fetch(`/api/chat?limit=${HISTORY_LIMIT}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) {
        if (!this._exited) this._setStatus('获取聊天记录失败');
        return;
      }
      const data = await resp.json();
      if (this._exited) return;

      (data.messages || []).forEach(msg => this._appendMessage(msg, false));
      if (this._seenIds.size === 0) {
        this._setStatus('暂无消息，来打个招呼吧');
      }
      this._scrollToBottom();
    } catch (e) {
      if (!this._exited) this._setStatus('网络异常，获取聊天记录失败');
    }
  }

  async _send() {
    if (this._sending || !this._input) return;

    const text = this._input.value.trim();
    if (!text) {
      this._toast('请输入消息内容');
      return;
    }
    if (text.length > MAX_LEN) {
      this._toast(`消息不能超过 ${MAX_LEN} 字（当前 ${text.length} 字）`);
      return;
    }
    if (!this._canChat()) {
      this._toast('游客模式无法聊天');
      return;
    }

    const now = Date.now();
    if (now - this._lastSendAt < COOLDOWN_MS) {
      this._toast('发言过于频繁，请稍后再试');
      return;
    }

    this._sending = true;
    this._lastSendAt = now;
    try {
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${game.state.getAuthToken()}`,
        },
        body: JSON.stringify({ message: text }),
      });

      let data = null;
      try { data = await resp.json(); } catch (e) { /* 非 JSON 响应按状态码提示 */ }

      if (this._exited) return;

      if (!resp.ok) {
        if (resp.status === 429) {
          this._toast(data?.error || '发言过于频繁，请稍后再试');
        } else if (resp.status === 400) {
          this._toast(data?.error || '消息不符合要求');
        } else {
          this._toast(data?.error || '发送失败');
        }
        return;
      }

      this._input.value = '';
      this._updateCounter();
      // Socket 广播通常先到，这里按 id 去重兜底
      if (data?.message) this._appendMessage(data.message);
    } catch (e) {
      if (!this._exited) this._toast('网络异常，发送失败');
    } finally {
      this._sending = false;
    }
  }

  /* ===================== Toast ===================== */

  _toast(msg) {
    this.container.addChild(createToast(msg, 2000));
  }
}
