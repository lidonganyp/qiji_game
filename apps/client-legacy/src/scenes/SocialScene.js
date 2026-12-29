/**
 * 社交中心场景 - 玄铁战纪
 * 排行榜 + 聊天 + 在线玩家（组队 / 交易暂未开放）
 */
import { Container, Graphics, Text } from 'pixi.js';
import { game } from '../main.js';
import { COLORS, SCREEN_W, SCREEN_H, QUALITY } from '../config/constants.js';
import { CLASS_LIST, ELEMENTS } from '../config/data.js';
import {
  createTopBar,
  createBottomNav,
  createButton,
  createScrollView,
  createItemIcon,
  createToast,
} from '../display/UIComponents.js';

/* ================================================================
   Layout constants
   ================================================================ */
const TOP_BAR_H = 80;
const TAB_BAR_H = 56;
const SUB_TAB_H = 44;
const BOTTOM_NAV_H = 90;
const CONTENT_Y = TOP_BAR_H + TAB_BAR_H;
const CONTENT_H = SCREEN_H - CONTENT_Y - BOTTOM_NAV_H;

const FONT_FAMILY = 'Microsoft YaHei, sans-serif';

const MAIN_TABS = [
  { id: 'leaderboard', label: '排行榜' },
  { id: 'chat', label: '聊天' },
  { id: 'online', label: '在线玩家' },
  { id: 'team', label: '组队' },
  { id: 'trade', label: '交易' },
];

// id 同时作为 /api/leaderboard 的 type 参数（power / level / layer / kills）
const LEADERBOARD_TYPES = [
  { id: 'power', label: '战力', icon: '⚔️', valueField: 'power' },
  { id: 'level', label: '等级', icon: '📈', valueField: 'level' },
  { id: 'layer', label: '熔炉层', icon: '🔥', valueField: 'forge_layer' },
  { id: 'kills', label: '击杀数', icon: '💀', valueField: 'total_kills' },
];

// 底部导航 tab → 场景名
const TAB_SCENES = {
  home: 'main',
  forge: 'forge',
  equip: 'equip',
  rank: 'social',
  daily: 'daily',
};

const CHAT_MAX_LEN = 50;
const CHAT_HISTORY_LIMIT = 30;
const CHAT_KEEP = 100;
const CHAT_SHOW_LEN = 26;
const CHAT_INPUT_W = SCREEN_W - 40 - 120 - 12;
const CHAT_INPUT_H = 60;
const ONLINE_TIMEOUT_MS = 5000;

// 服务端 player_presence.current_map 默认值
const MAP_LABELS = { main: '主城' };

/* ================================================================
   SocialScene
   ================================================================ */
export class SocialScene {
  constructor(app) {
    this.app = app;
    this.container = new Container();

    this._activeMainTab = 'leaderboard';
    this._activeSubTab = 'power';
    this._mainTabButtons = [];
    this._subTabButtons = [];
    this._contentContainer = null;
    this._overlay = null;
    this._listeners = [];
    this._timeouts = [];
    this._exited = false;

    // 排行榜
    this._lbView = null;
    this._lbSeq = 0;

    // 在线玩家
    this._onlineSeq = 0;

    // 自己的 username（高亮自己用），来自 /api/profile
    this._myUsername = null;
    this._myUsernamePromise = null;

    // 聊天
    this._chatMessages = [];
    this._chatLoaded = false;
    this._chatError = null;
    this._chatSending = false;
    this._chatDraft = '';
    this._chatFocused = false;
    this._chatInput = null;
    this._chatInputHandlers = null;
    this._chatScroll = null;
    this._chatListContent = null;
    this._chatInputBg = null;
    this._chatDraftText = null;
    this._chatPlaceholder = null;
    this._chatCountText = null;
  }

  /* ===================== Lifecycle ===================== */

  async onEnter() {
    this._buildBackground();
    this._buildTopBar();
    this._buildMainTabs();
    this._buildBottomNav();
    this._bindListeners();
    this._rebuildContent();
  }

  onExit() {
    this._exited = true;
    this._unbindListeners();
    this._clearTimeouts();
    this._destroyChatInput();
    this._removeOverlay();
    this._disposeContent();
  }

  /* ===================== Background ===================== */

  _buildBackground() {
    const bg = new Graphics();
    bg.beginFill(COLORS.BG_DARK);
    bg.drawRect(0, 0, SCREEN_W, SCREEN_H);
    bg.endFill();
    this.container.addChild(bg);
  }

  /* ===================== Top Bar ===================== */

  _buildTopBar() {
    const topBar = createTopBar('社交', true);
    topBar.onBack(() => game.scene.back());
    this.container.addChild(topBar.container);
  }

  /* ===================== Bottom Nav ===================== */

  _buildBottomNav() {
    const nav = createBottomNav('rank');
    nav.onTabChange((tabId) => this._gotoTab(tabId));
    this.container.addChild(nav.container);
  }

  /** tab → 场景；未注册的场景（如 daily）回退到 main */
  _gotoTab(tabId) {
    const target = TAB_SCENES[tabId] || 'main';
    const sceneName = this._isSceneRegistered(target) ? target : 'main';
    if (sceneName === game.scene.getCurrentName()) return;
    try {
      const p = game.scene.goto(sceneName);
      if (p && typeof p.catch === 'function') {
        p.catch(err => console.warn('[SocialScene] 场景跳转失败：', err));
      }
    } catch (e) {
      console.warn('[SocialScene] 场景跳转失败：', e);
    }
  }

  _isSceneRegistered(name) {
    const scenes = game.scene && game.scene._scenes;
    if (scenes && typeof scenes.has === 'function') return scenes.has(name);
    // 无法确认注册表时按已注册处理，由 SceneManager 自行兜底
    return true;
  }

  /* ===================== Main Tabs ===================== */

  _buildMainTabs() {
    const tabBar = new Container();
    tabBar.position.set(0, TOP_BAR_H);

    const bg = new Graphics();
    bg.beginFill(COLORS.BG_PANEL, 0.9);
    bg.lineStyle(1, COLORS.GOLD, 0.2);
    bg.drawRect(0, 0, SCREEN_W, TAB_BAR_H);
    bg.endFill();
    tabBar.addChild(bg);

    const tabW = SCREEN_W / MAIN_TABS.length;

    MAIN_TABS.forEach((tab, i) => {
      const tc = new Container();
      tc.eventMode = 'static';
      tc.cursor = 'pointer';
      tc.position.set(i * tabW, 0);

      const hitArea = new Graphics();
      hitArea.beginFill(0xffffff, 0.001);
      hitArea.drawRect(0, 0, tabW, TAB_BAR_H);
      hitArea.endFill();
      tc.addChild(hitArea);

      const label = new Text(tab.label, {
        fontFamily: FONT_FAMILY,
        fontSize: 15,
        fill: '#888888',
      });
      label.anchor.set(0.5);
      label.position.set(tabW / 2, TAB_BAR_H / 2 - 4);
      tc.addChild(label);

      const indicator = new Graphics();
      indicator.beginFill(COLORS.GOLD, 1);
      indicator.drawRoundedRect(tabW / 2 - 16, TAB_BAR_H - 4, 32, 3, 1);
      indicator.endFill();
      indicator.visible = tab.id === this._activeMainTab;
      tc.addChild(indicator);

      tc.on('pointerdown', () => tc.scale.set(0.95));
      tc.on('pointerup', () => {
        tc.scale.set(1.0);
        this._setMainTab(tab.id);
      });
      tc.on('pointerupoutside', () => tc.scale.set(1.0));

      tabBar.addChild(tc);
      this._mainTabButtons.push({ container: tc, label, indicator, tabId: tab.id });
    });

    this.container.addChild(tabBar);
    this._updateMainTabHighlight();
  }

  _setMainTab(tabId) {
    if (this._activeMainTab === tabId) return;
    this._activeMainTab = tabId;
    this._updateMainTabHighlight();
    this._rebuildContent();
  }

  _updateMainTabHighlight() {
    this._mainTabButtons.forEach(tb => {
      const isActive = tb.tabId === this._activeMainTab;
      tb.label.style.fill = isActive ? '#ffc832' : '#888888';
      tb.label.style.fontWeight = isActive ? 'bold' : 'normal';
      tb.label.style.fontSize = isActive ? 17 : 15;
      tb.indicator.visible = isActive;
    });
  }

  /* ===================== Content Router ===================== */

  _rebuildContent() {
    this._disposeContent();

    switch (this._activeMainTab) {
      case 'leaderboard':
        this._buildLeaderboardContent();
        break;
      case 'chat':
        this._buildChatContent();
        break;
      case 'online':
        this._buildOnlinePlayersContent();
        break;
      case 'team':
        this._buildTeamContent();
        break;
      case 'trade':
        this._buildTradeContent();
        break;
    }
  }

  _disposeContent() {
    if (this._chatInput) this._chatInput.blur();
    this._lbView = null;
    this._chatScroll = null;
    this._chatListContent = null;
    this._chatInputBg = null;
    this._chatDraftText = null;
    this._chatPlaceholder = null;
    this._chatCountText = null;
    this._chatFocused = false;

    if (this._contentContainer) {
      if (this._contentContainer.parent) {
        this._contentContainer.parent.removeChild(this._contentContainer);
      }
      this._contentContainer.destroy({ children: true });
      this._contentContainer = null;
    }
  }

  /* ===================== Leaderboard ===================== */

  _buildLeaderboardContent() {
    this._subTabButtons = [];
    const content = new Container();
    this._contentContainer = content;

    // 子榜切换栏
    const subTabBar = new Container();
    subTabBar.position.set(0, CONTENT_Y);

    const subBg = new Graphics();
    subBg.beginFill(COLORS.BG_CARD, 0.6);
    subBg.drawRect(0, 0, SCREEN_W, SUB_TAB_H);
    subBg.endFill();
    subTabBar.addChild(subBg);

    const subTabW = SCREEN_W / LEADERBOARD_TYPES.length;

    LEADERBOARD_TYPES.forEach((type, i) => {
      const tc = new Container();
      tc.eventMode = 'static';
      tc.cursor = 'pointer';
      tc.position.set(i * subTabW, 0);

      const hitArea = new Graphics();
      hitArea.beginFill(0xffffff, 0.001);
      hitArea.drawRect(0, 0, subTabW, SUB_TAB_H);
      hitArea.endFill();
      tc.addChild(hitArea);

      const label = new Text(`${type.icon} ${type.label}`, {
        fontFamily: FONT_FAMILY,
        fontSize: 13,
        fill: '#888888',
      });
      label.anchor.set(0.5);
      label.position.set(subTabW / 2, SUB_TAB_H / 2);
      tc.addChild(label);

      tc.on('pointerup', () => {
        if (this._activeSubTab === type.id) return;
        this._activeSubTab = type.id;
        this._updateSubTabHighlight();
        this._fetchAndDisplayLeaderboard(type.id);
      });

      subTabBar.addChild(tc);
      this._subTabButtons.push({ label, tabId: type.id });
    });

    content.addChild(subTabBar);
    this._updateSubTabHighlight();

    this.container.addChild(content);

    this._fetchAndDisplayLeaderboard(this._activeSubTab);
  }

  _updateSubTabHighlight() {
    this._subTabButtons.forEach(tb => {
      const isActive = tb.tabId === this._activeSubTab;
      tb.label.style.fill = isActive ? '#ffc832' : '#888888';
      tb.label.style.fontWeight = isActive ? 'bold' : 'normal';
    });
  }

  /** 拉取真实榜单；失败显示"加载失败"，空榜显示"暂无数据"（不造数据） */
  async _fetchAndDisplayLeaderboard(typeId) {
    const content = this._contentContainer;
    if (!content) return;

    const seq = ++this._lbSeq;
    const type = LEADERBOARD_TYPES.find(t => t.id === typeId) || LEADERBOARD_TYPES[0];

    this._removeLeaderboardView();

    const listY = CONTENT_Y + SUB_TAB_H;
    const listH = CONTENT_H - SUB_TAB_H;

    const loadingText = new Text('加载中...', {
      fontFamily: FONT_FAMILY,
      fontSize: 16,
      fill: '#888888',
    });
    loadingText.anchor.set(0.5);
    loadingText.position.set(SCREEN_W / 2, listY + 60);
    content.addChild(loadingText);

    const myUsername = await this._loadMyUsername();

    let rows = null;
    let failReason = '';
    const token = game.state.getAuthToken();
    if (!token) {
      failReason = '未登录';
    } else {
      try {
        const resp = await fetch(`/api/leaderboard?type=${type.id}&limit=50`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!resp.ok) {
          failReason = resp.status === 401 ? '登录已过期' : '加载失败';
        } else {
          const data = await resp.json();
          rows = Array.isArray(data && data.leaderboard) ? data.leaderboard : [];
        }
      } catch (e) {
        failReason = '加载失败';
      }
    }

    // 已切换子榜 / 已离开排行榜页：丢弃本次结果
    if (this._exited || seq !== this._lbSeq || this._contentContainer !== content || content.destroyed) {
      return;
    }

    if (loadingText.parent) loadingText.parent.removeChild(loadingText);
    loadingText.destroy();

    if (failReason) {
      this._lbView = this._createCenteredMessage(
        '加载失败',
        failReason === '加载失败' ? '请稍后重试' : failReason,
        listY,
        listH
      );
      this._contentContainer.addChild(this._lbView);
      return;
    }

    if (rows.length === 0) {
      this._lbView = this._createCenteredMessage('暂无数据', '', listY, listH);
      this._contentContainer.addChild(this._lbView);
      return;
    }

    const entries = rows.map((row, i) => ({
      rank: i + 1,
      name: row.display_name || row.username || '未知玩家',
      value: row[type.valueField] ?? 0,
      // 用 username 比较（display_name 可能重名）
      isPlayer: !!myUsername && row.username === myUsername,
    }));

    this._displayLeaderboard(entries, type, listY, listH);
  }

  _removeLeaderboardView() {
    if (this._lbView) {
      if (this._lbView.parent) this._lbView.parent.removeChild(this._lbView);
      this._lbView.destroy({ children: true });
      this._lbView = null;
    }
  }

  _createCenteredMessage(title, sub, startY, height) {
    const box = new Container();
    box.position.set(0, startY);

    const titleText = new Text(title, {
      fontFamily: FONT_FAMILY,
      fontSize: 18,
      fill: '#888888',
    });
    titleText.anchor.set(0.5);
    titleText.position.set(SCREEN_W / 2, height / 2 - (sub ? 16 : 0));
    box.addChild(titleText);

    if (sub) {
      const subText = new Text(sub, {
        fontFamily: FONT_FAMILY,
        fontSize: 13,
        fill: '#666666',
      });
      subText.anchor.set(0.5);
      subText.position.set(SCREEN_W / 2, height / 2 + 16);
      box.addChild(subText);
    }

    return box;
  }

  _displayLeaderboard(entries, type, startY, height) {
    const { container: scrollView, content } = createScrollView(SCREEN_W, height);
    scrollView.position.set(0, startY);
    this._lbView = scrollView;
    this._contentContainer.addChild(scrollView);

    const inner = new Container();
    inner.x = 20;
    content.addChild(inner);

    // 表头
    const headerBg = new Graphics();
    headerBg.beginFill(COLORS.GOLD, 0.1);
    headerBg.drawRoundedRect(0, 0, SCREEN_W - 40, 36, 8);
    headerBg.endFill();
    inner.addChild(headerBg);

    const rankHeader = new Text('排名', {
      fontFamily: FONT_FAMILY,
      fontSize: 13, fill: '#ffc832', fontWeight: 'bold',
    });
    rankHeader.position.set(10, 10);
    inner.addChild(rankHeader);

    const nameHeader = new Text('玩家', {
      fontFamily: FONT_FAMILY,
      fontSize: 13, fill: '#ffc832', fontWeight: 'bold',
    });
    nameHeader.position.set(100, 10);
    inner.addChild(nameHeader);

    const valHeader = new Text(type.label, {
      fontFamily: FONT_FAMILY,
      fontSize: 13, fill: '#ffc832', fontWeight: 'bold',
    });
    valHeader.anchor.set(1, 0);
    valHeader.position.set(SCREEN_W - 60, 10);
    inner.addChild(valHeader);

    let cursorY = 42;

    entries.forEach((entry) => {
      const isPlayer = entry.isPlayer;
      const rowH = 44;
      const rowW = SCREEN_W - 40;

      const row = new Container();

      const rowBg = new Graphics();
      if (isPlayer) {
        rowBg.beginFill(COLORS.GOLD, 0.15);
      } else if (entry.rank <= 3) {
        rowBg.beginFill(COLORS.BG_CARD, 0.6);
      } else {
        rowBg.beginFill(COLORS.BG_CARD, 0.3);
      }
      rowBg.lineStyle(1, isPlayer ? COLORS.GOLD : 0x333333, isPlayer ? 0.5 : 0.2);
      rowBg.drawRoundedRect(0, 0, rowW, rowH, 8);
      rowBg.endFill();
      row.addChild(rowBg);

      const rankIcons = { 1: '🥇', 2: '🥈', 3: '🥉' };
      const rankText = rankIcons[entry.rank] || `${entry.rank}`;
      const rank = new Text(rankText, {
        fontFamily: FONT_FAMILY,
        fontSize: entry.rank <= 3 ? 20 : 15,
        fill: entry.rank <= 3 ? '#ffffff' : (isPlayer ? '#ffc832' : '#cccccc'),
        fontWeight: isPlayer ? 'bold' : 'normal',
      });
      rank.anchor.set(0.5, 0.5);
      rank.position.set(30, rowH / 2);
      row.addChild(rank);

      const name = new Text(
        isPlayer ? `${entry.name} (你)` : entry.name,
        {
          fontFamily: FONT_FAMILY,
          fontSize: 15,
          fill: isPlayer ? '#ffc832' : '#cccccc',
          fontWeight: isPlayer ? 'bold' : 'normal',
        }
      );
      name.position.set(65, (rowH - name.height) / 2);
      row.addChild(name);

      const val = new Text(this._formatValue(entry.value, type.id), {
        fontFamily: FONT_FAMILY,
        fontSize: 16,
        fill: isPlayer ? '#ffc832' : '#ffffff',
        fontWeight: 'bold',
      });
      val.anchor.set(1, 0.5);
      val.position.set(rowW - 10, rowH / 2);
      row.addChild(val);

      row.position.set(0, cursorY);
      inner.addChild(row);
      cursorY += rowH + 4;
    });
  }

  /* ===================== Chat ===================== */

  _buildChatContent() {
    const content = new Container();
    this._contentContainer = content;

    const areaY = CONTENT_Y + 8;
    const listH = CONTENT_H - CHAT_INPUT_H - 24;

    const { container: scrollView, content: listContent } = createScrollView(SCREEN_W, listH);
    scrollView.position.set(0, areaY);
    this._chatScroll = scrollView;
    this._chatListContent = listContent;
    content.addChild(scrollView);

    // 输入栏
    const inputY = areaY + listH + 8;

    const box = new Container();
    box.position.set(20, inputY);
    box.eventMode = 'static';
    box.cursor = 'pointer';
    box.on('pointerup', () => this._focusChatInput());

    const bg = new Graphics();
    this._chatInputBg = bg;
    box.addChild(bg);

    this._chatDraftText = new Text('', {
      fontFamily: FONT_FAMILY,
      fontSize: 16,
      fill: '#ffffff',
    });
    this._chatDraftText.position.set(14, (CHAT_INPUT_H - 20) / 2);
    box.addChild(this._chatDraftText);

    this._chatPlaceholder = new Text('点击这里输入消息…', {
      fontFamily: FONT_FAMILY,
      fontSize: 16,
      fill: '#666666',
    });
    this._chatPlaceholder.position.set(14, (CHAT_INPUT_H - 20) / 2);
    box.addChild(this._chatPlaceholder);

    this._chatCountText = new Text('', {
      fontFamily: FONT_FAMILY,
      fontSize: 12,
      fill: '#666666',
    });
    this._chatCountText.anchor.set(1, 0.5);
    this._chatCountText.position.set(CHAT_INPUT_W - 12, CHAT_INPUT_H / 2);
    box.addChild(this._chatCountText);

    content.addChild(box);

    const sendBtn = createButton('发送', 120, CHAT_INPUT_H, {
      bg: 0x223300,
      border: COLORS.GOLD,
      textColor: '#ffc832',
      fontSize: 18,
    });
    sendBtn.container.position.set(SCREEN_W - 20 - 120, inputY);
    sendBtn.onClick(() => this._sendChatMessage());
    content.addChild(sendBtn.container);

    this.container.addChild(content);

    this._ensureChatInput();
    this._updateChatInputFocus(this._chatFocused);
    this._syncChatInput();
    this._renderChatMessages();

    this._loadMyUsername().then(() => this._renderChatMessages());

    if (!this._chatLoaded) this._loadChatHistory();
  }

  /** 隐藏的 DOM 输入框：承接键盘 / 输入法输入，画面内只做镜像显示 */
  _ensureChatInput() {
    if (this._chatInput) return;

    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = CHAT_MAX_LEN;
    input.autocomplete = 'off';
    input.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;border:0;padding:0;margin:0;z-index:-1;pointer-events:none;';

    this._chatInputHandlers = {
      input: () => {
        this._chatDraft = input.value.slice(0, CHAT_MAX_LEN);
        this._syncChatInput();
      },
      keydown: (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this._sendChatMessage();
        }
      },
      focus: () => this._updateChatInputFocus(true),
      blur: () => this._updateChatInputFocus(false),
    };
    Object.entries(this._chatInputHandlers).forEach(([type, fn]) => {
      input.addEventListener(type, fn);
    });

    document.body.appendChild(input);
    this._chatInput = input;
  }

  _destroyChatInput() {
    if (!this._chatInput) return;
    const input = this._chatInput;
    Object.entries(this._chatInputHandlers || {}).forEach(([type, fn]) => {
      input.removeEventListener(type, fn);
    });
    input.blur();
    if (input.parentNode) input.parentNode.removeChild(input);
    this._chatInput = null;
    this._chatInputHandlers = null;
  }

  _focusChatInput() {
    if (!this._chatInput) this._ensureChatInput();
    if (this._chatInput) this._chatInput.focus();
  }

  _updateChatInputFocus(focused) {
    this._chatFocused = !!focused;
    const bg = this._chatInputBg;
    if (!bg || bg.destroyed) return;
    bg.clear();
    bg.beginFill(COLORS.BG_CARD, 0.9);
    bg.lineStyle(2, this._chatFocused ? COLORS.GOLD : 0x333333, this._chatFocused ? 0.8 : 0.6);
    bg.drawRoundedRect(0, 0, CHAT_INPUT_W, CHAT_INPUT_H, 10);
    bg.endFill();
  }

  _syncChatInput() {
    if (this._chatInput && this._chatInput.value !== this._chatDraft) {
      this._chatInput.value = this._chatDraft;
    }
    const draftText = this._chatDraftText;
    if (!draftText || draftText.destroyed) return;

    const draft = this._chatDraft || '';
    draftText.text = draft.length > CHAT_SHOW_LEN ? `…${draft.slice(-CHAT_SHOW_LEN)}` : draft;
    if (this._chatPlaceholder && !this._chatPlaceholder.destroyed) {
      this._chatPlaceholder.visible = draft.length === 0;
    }
    if (this._chatCountText && !this._chatCountText.destroyed) {
      this._chatCountText.text = `${draft.length}/${CHAT_MAX_LEN}`;
    }
  }

  _mergeChatMessages(list) {
    const byId = new Map();
    this._chatMessages.forEach(m => byId.set(m.id, m));
    list.forEach((m, i) => {
      if (!m || !m.message) return;
      const id = m.id != null ? m.id : `local_${Date.now()}_${i}`;
      if (byId.has(id)) return;
      byId.set(id, {
        id,
        message: m.message,
        username: m.username,
        display_name: m.display_name,
        created_at: m.created_at,
      });
    });
    this._chatMessages = [...byId.values()]
      .sort((a, b) => (Number(a.id) || 0) - (Number(b.id) || 0))
      .slice(-CHAT_KEEP);
  }

  async _loadChatHistory() {
    this._chatLoaded = true;
    this._chatError = null;

    const token = game.state.getAuthToken();
    if (!token) {
      this._chatError = '未登录，无法查看聊天';
      this._renderChatMessages();
      return;
    }

    try {
      const resp = await fetch(`/api/chat?limit=${CHAT_HISTORY_LIMIT}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      this._mergeChatMessages(Array.isArray(data && data.messages) ? data.messages : []);
    } catch (e) {
      this._chatError = '加载失败';
    }

    this._renderChatMessages();
  }

  _renderChatMessages() {
    const list = this._chatListContent;
    if (this._exited || !list || list.destroyed) return;

    list.removeChildren().forEach(child => child.destroy({ children: true }));

    let cursorY = 12;

    if (this._chatError) {
      const errText = new Text(this._chatError, {
        fontFamily: FONT_FAMILY,
        fontSize: 14,
        fill: '#ff6666',
      });
      errText.position.set(20, cursorY);
      list.addChild(errText);
      cursorY += 30;
    }

    if (this._chatMessages.length === 0) {
      if (!this._chatError) {
        const empty = new Text('暂无消息', {
          fontFamily: FONT_FAMILY,
          fontSize: 16,
          fill: '#666666',
        });
        empty.anchor.set(0.5, 0);
        empty.position.set(SCREEN_W / 2, 40);
        list.addChild(empty);
      }
    } else {
      this._chatMessages.forEach(msg => {
        const isMe = !!this._myUsername && msg.username === this._myUsername;
        const nameText = new Text(isMe ? '我' : (msg.display_name || msg.username || '未知玩家'), {
          fontFamily: FONT_FAMILY,
          fontSize: 13,
          fill: isMe ? '#ffc832' : '#66aaff',
          fontWeight: 'bold',
        });
        nameText.position.set(20, cursorY);
        list.addChild(nameText);

        const bodyText = new Text(msg.message || '', {
          fontFamily: FONT_FAMILY,
          fontSize: 16,
          fill: '#ffffff',
          wordWrap: true,
          wordWrapWidth: SCREEN_W - 60,
          breakWords: true,
        });
        bodyText.position.set(20, cursorY + 20);
        list.addChild(bodyText);

        cursorY += 20 + bodyText.height + 12;
      });
    }

    if (this._chatScroll && !this._chatScroll.destroyed) {
      this._chatScroll.scrollTo(-99999, false);
    }
  }

  async _sendChatMessage() {
    if (this._chatSending) return;

    const text = (this._chatDraft || '').trim();
    if (!text) return;
    if (text.length > CHAT_MAX_LEN) {
      this._showToast(`消息不能超过${CHAT_MAX_LEN}字`);
      return;
    }

    const token = game.state.getAuthToken();
    if (!token) {
      this._showToast('未登录，无法发言');
      return;
    }

    this._chatSending = true;
    try {
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: text }),
      });

      if (resp.status === 429) {
        this._showToast('发言过于频繁，请稍后再试');
        return;
      }
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        this._showToast(err.error || '发送失败');
        return;
      }

      const data = await resp.json().catch(() => null);
      // socket 广播也会推送同一条消息，按 id 去重
      if (data && data.message) this._mergeChatMessages([data.message]);
      this._chatDraft = '';
      this._syncChatInput();
      this._renderChatMessages();
    } catch (e) {
      this._showToast('发送失败');
    } finally {
      this._chatSending = false;
    }
  }

  /* ===================== Online Players ===================== */

  _buildOnlinePlayersContent() {
    const content = new Container();
    this._contentContainer = content;
    this.container.addChild(content);
    this._loadOnlinePlayers(content);
  }

  async _loadOnlinePlayers(content) {
    const seq = ++this._onlineSeq;
    const listY = CONTENT_Y + 8;
    const listH = CONTENT_H - 16;

    const loadingText = new Text('加载中...', {
      fontFamily: FONT_FAMILY,
      fontSize: 16,
      fill: '#888888',
    });
    loadingText.anchor.set(0.5);
    loadingText.position.set(SCREEN_W / 2, listY + 60);
    content.addChild(loadingText);

    let players = null;
    let failReason = '';

    if (!game.socket || !game.socket.isConnected()) {
      failReason = '未连接服务器';
    } else {
      try {
        const result = await Promise.race([
          game.socket.getOnlinePlayers(),
          new Promise((_, reject) => {
            const t = setTimeout(() => reject(new Error('timeout')), ONLINE_TIMEOUT_MS);
            this._timeouts.push(t);
          }),
        ]);
        if (Array.isArray(result)) players = result;
        else failReason = '加载失败';
      } catch (e) {
        failReason = '加载失败';
      }
    }

    if (this._exited || seq !== this._onlineSeq || this._contentContainer !== content || content.destroyed) {
      return;
    }

    if (loadingText.parent) loadingText.parent.removeChild(loadingText);
    loadingText.destroy();

    if (failReason) {
      content.addChild(this._createCenteredMessage(failReason, '', listY, listH));
      return;
    }
    if (players.length === 0) {
      content.addChild(this._createCenteredMessage('暂无在线玩家', '', listY, listH));
      return;
    }

    const { container: scrollView, content: listContent } = createScrollView(SCREEN_W, listH);
    scrollView.position.set(0, listY);
    content.addChild(scrollView);

    let cursorY = 8;
    players.forEach(p => {
      const name = p.display_name || p.username || '未知玩家';
      const rowW = SCREEN_W - 40;
      const rowH = 60;

      const row = new Container();
      row.position.set(20, cursorY);
      row.eventMode = 'static';
      row.cursor = 'pointer';
      row.on('pointerup', () => this._showPlayerInfo({ id: p.id, name }));

      const rowBg = new Graphics();
      rowBg.beginFill(COLORS.BG_CARD, 0.6);
      rowBg.lineStyle(1, 0x333333, 0.3);
      rowBg.drawRoundedRect(0, 0, rowW, rowH, 8);
      rowBg.endFill();
      row.addChild(rowBg);

      const nameText = new Text(name, {
        fontFamily: FONT_FAMILY,
        fontSize: 16,
        fill: '#ffc832',
        fontWeight: 'bold',
      });
      nameText.position.set(14, 8);
      row.addChild(nameText);

      const subText = new Text(
        `Lv.${p.level || 1}　战力 ${Number(p.power || 0).toLocaleString()}`,
        {
          fontFamily: FONT_FAMILY,
          fontSize: 13,
          fill: '#aaaaaa',
        }
      );
      subText.position.set(14, 34);
      row.addChild(subText);

      const mapText = new Text(
        `📍 ${MAP_LABELS[p.current_map] || p.current_map || '未知'}`,
        {
          fontFamily: FONT_FAMILY,
          fontSize: 13,
          fill: '#888888',
        }
      );
      mapText.anchor.set(1, 0.5);
      mapText.position.set(rowW - 14, rowH / 2);
      row.addChild(mapText);

      listContent.addChild(row);
      cursorY += rowH + 8;
    });
  }

  /* ===================== Team / Trade（暂未开放） ===================== */

  _buildTeamContent() {
    this._buildComingSoon('👥', '组队', '组队功能暂未开放');
  }

  _buildTradeContent() {
    this._buildComingSoon('🤝', '交易', '交易功能暂未开放');
  }

  _buildComingSoon(icon, title, desc) {
    const content = new Container();
    this._contentContainer = content;

    const centerY = CONTENT_Y + CONTENT_H / 2;

    const bgPanel = new Graphics();
    bgPanel.beginFill(COLORS.BG_CARD, 0.3);
    bgPanel.drawRoundedRect(30, centerY - 120, SCREEN_W - 60, 240, 16);
    bgPanel.endFill();
    content.addChild(bgPanel);

    const iconText = new Text(icon, { fontSize: 64 });
    iconText.anchor.set(0.5);
    iconText.position.set(SCREEN_W / 2, centerY - 60);
    iconText.alpha = 0.5;
    content.addChild(iconText);

    const titleText = new Text(title, {
      fontFamily: FONT_FAMILY,
      fontSize: 22,
      fill: '#ffc832',
      fontWeight: 'bold',
    });
    titleText.anchor.set(0.5, 0);
    titleText.position.set(SCREEN_W / 2, centerY + 10);
    content.addChild(titleText);

    const notOpen = new Text('暂未开放', {
      fontFamily: FONT_FAMILY,
      fontSize: 18,
      fill: '#ff8844',
      fontWeight: 'bold',
    });
    notOpen.anchor.set(0.5, 0);
    notOpen.position.set(SCREEN_W / 2, centerY + 44);
    content.addChild(notOpen);

    const descText = new Text(desc, {
      fontFamily: FONT_FAMILY,
      fontSize: 14,
      fill: '#888888',
      wordWrap: true,
      wordWrapWidth: SCREEN_W - 120,
      align: 'center',
    });
    descText.anchor.set(0.5, 0);
    descText.position.set(SCREEN_W / 2, centerY + 76);
    content.addChild(descText);

    this.container.addChild(content);
  }

  /* ===================== Player Info Popup ===================== */

  /** 查看玩家详情（GET /api/player/:id） */
  _showPlayerInfo(player) {
    if (this._exited) return;
    this._removeOverlay();

    const overlay = new Container();

    const mask = new Graphics();
    mask.beginFill(0x000000, 0.7);
    mask.drawRect(0, 0, SCREEN_W, SCREEN_H);
    mask.endFill();
    mask.eventMode = 'static';
    mask.cursor = 'pointer';
    mask.on('pointerup', () => this._removeOverlay());
    overlay.addChild(mask);

    const PANEL_W = SCREEN_W - 80;
    const PANEL_H = 620;
    const px = 40;
    const py = (SCREEN_H - PANEL_H) / 2;

    const panel = new Graphics();
    panel.beginFill(COLORS.BG_PANEL, 0.95);
    panel.lineStyle(2, COLORS.GOLD, 0.8);
    panel.drawRoundedRect(px, py, PANEL_W, PANEL_H, 16);
    panel.endFill();
    overlay.addChild(panel);

    const closeBtn = new Text('✕', {
      fontFamily: FONT_FAMILY,
      fontSize: 28, fill: '#888888',
    });
    closeBtn.anchor.set(0.5);
    closeBtn.position.set(px + PANEL_W - 25, py + 20);
    closeBtn.eventMode = 'static';
    closeBtn.cursor = 'pointer';
    closeBtn.on('pointerup', () => this._removeOverlay());
    overlay.addChild(closeBtn);

    const body = new Container();
    overlay.addChild(body);

    this._overlay = overlay;
    this.container.addChild(overlay);

    this._loadPlayerDetail(player, overlay, body, px, py, PANEL_W);
  }

  async _loadPlayerDetail(player, overlay, body, px, py, panelW) {
    const loading = new Text('加载中...', {
      fontFamily: FONT_FAMILY,
      fontSize: 16,
      fill: '#888888',
    });
    loading.anchor.set(0.5, 0);
    loading.position.set(SCREEN_W / 2, py + 60);
    body.addChild(loading);

    let data = null;
    try {
      const resp = await fetch(`/api/player/${encodeURIComponent(player.id)}`);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      data = await resp.json();
    } catch (e) {
      data = null;
    }

    if (this._exited || this._overlay !== overlay || overlay.destroyed) return;

    body.removeChildren().forEach(child => child.destroy({ children: true }));

    if (!data || !data.user) {
      const err = new Text('加载失败', {
        fontFamily: FONT_FAMILY,
        fontSize: 18,
        fill: '#888888',
      });
      err.anchor.set(0.5, 0);
      err.position.set(SCREEN_W / 2, py + 60);
      body.addChild(err);
      return;
    }

    const user = data.user;
    const stats = data.stats || {};
    const equip = data.equip || null;
    const classData = CLASS_LIST.find(c => c.id === (equip && equip.classId)) || null;
    const element = equip && equip.element ? ELEMENTS[equip.element] : null;

    const icon = new Text(classData ? classData.icon : '⚔️', { fontSize: 48 });
    icon.anchor.set(0.5, 0);
    icon.position.set(SCREEN_W / 2, py + 20);
    body.addChild(icon);

    const name = new Text(user.display_name || player.name || '未知玩家', {
      fontFamily: FONT_FAMILY,
      fontSize: 22, fill: '#ffc832', fontWeight: 'bold',
    });
    name.anchor.set(0.5, 0);
    name.position.set(SCREEN_W / 2, py + 78);
    body.addChild(name);

    const lines = [
      `用户名：${user.username || '-'}`,
      `等级：Lv.${stats.level ?? 1}　战力：${Number(stats.power || 0).toLocaleString()}`,
      `熔炉层：第 ${stats.forgeLayer ?? 1} 层　击杀数：${Number(stats.totalKills || 0).toLocaleString()}`,
      `转生：${stats.rebirth ?? 0}　职业：${classData ? classData.name : '未知'}`,
      `元素：${element ? `${element.icon} ${element.name}` : '未知'}`,
    ];

    let infoY = py + 116;
    lines.forEach(line => {
      const t = new Text(line, {
        fontFamily: FONT_FAMILY,
        fontSize: 15, fill: '#cccccc',
      });
      t.anchor.set(0.5, 0);
      t.position.set(SCREEN_W / 2, infoY);
      body.addChild(t);
      infoY += 26;
    });

    const eqTitle = new Text('装备', {
      fontFamily: FONT_FAMILY,
      fontSize: 16, fill: '#ffc832', fontWeight: 'bold',
    });
    eqTitle.position.set(px + 30, infoY + 8);
    body.addChild(eqTitle);

    const items = equip && Array.isArray(equip.equipment) ? equip.equipment : [];
    if (items.length === 0) {
      const empty = new Text('暂无装备', {
        fontFamily: FONT_FAMILY,
        fontSize: 14, fill: '#666666',
      });
      empty.position.set(px + 30, infoY + 40);
      body.addChild(empty);
      return;
    }

    const cellW = (panelW - 60) / 4;
    items.slice(0, 8).forEach((item, i) => {
      const col = i % 4;
      const rowIdx = Math.floor(i / 4);

      const cell = new Container();
      cell.position.set(px + 30 + col * cellW, infoY + 40 + rowIdx * 104);

      const iconC = createItemIcon(item, 56);
      iconC.position.set((cellW - 56) / 2, 0);
      cell.addChild(iconC);

      const qColor = QUALITY[item.quality] ? QUALITY[item.quality].color : 0xcccccc;
      const itemName = new Text(item.name || '?', {
        fontFamily: FONT_FAMILY,
        fontSize: 12,
        fill: `#${qColor.toString(16).padStart(6, '0')}`,
        wordWrap: true,
        wordWrapWidth: cellW - 8,
        breakWords: true,
        align: 'center',
      });
      itemName.anchor.set(0.5, 0);
      itemName.position.set(cellW / 2, 60);
      cell.addChild(itemName);

      body.addChild(cell);
    });
  }

  /* ===================== Listeners ===================== */

  _bindListeners() {
    // 服务端聊天广播（onExit 必须取消监听）
    const unsub = game.events.on('chat:message', (msg) => {
      if (!msg || !msg.message) return;
      this._mergeChatMessages([msg]);
      if (this._activeMainTab === 'chat') this._renderChatMessages();
    });
    this._listeners.push(unsub);
  }

  _unbindListeners() {
    this._listeners.forEach(fn => { if (typeof fn === 'function') fn(); });
    this._listeners = [];
  }

  _clearTimeouts() {
    this._timeouts.forEach(clearTimeout);
    this._timeouts = [];
  }

  /* ===================== Helpers ===================== */

  /** 自己的 username（/api/profile），整个场景生命周期只请求一次 */
  _loadMyUsername() {
    if (!this._myUsernamePromise) {
      this._myUsernamePromise = (async () => {
        const token = game.state.getAuthToken();
        if (!token) return null;
        try {
          const resp = await fetch('/api/profile', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!resp.ok) return null;
          const data = await resp.json();
          this._myUsername = (data && data.user && data.user.username) || null;
        } catch (e) {
          this._myUsername = null;
        }
        return this._myUsername;
      })();
    }
    return this._myUsernamePromise;
  }

  _showToast(msg) {
    if (this._exited || this.container.destroyed) return;
    this.container.addChild(createToast(msg));
  }

  _formatValue(value, typeId) {
    const v = Number(value) || 0;
    if (typeId === 'power' || typeId === 'kills') return v.toLocaleString();
    if (typeId === 'level') return `Lv.${v}`;
    if (typeId === 'layer') return `第${v}层`;
    return `${v}`;
  }

  _removeOverlay() {
    if (this._overlay) {
      if (this._overlay.parent) this._overlay.parent.removeChild(this._overlay);
      this._overlay.destroy({ children: true });
      this._overlay = null;
    }
  }
}
