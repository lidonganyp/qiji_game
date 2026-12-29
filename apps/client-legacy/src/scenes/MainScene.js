/**
 * 主城场景 - 玄铁战纪
 * 玩家角色展示 + 功能入口网格 + 状态栏 + 底部导航
 * 画布 750x1334 竖屏
 */
import { Container, Graphics, Text } from 'pixi.js';
import { game } from '../main.js';
import { COLORS, FONT, SCREEN_W, SCREEN_H } from '../config/constants.js';
import { CLASS_LIST, ELEMENTS, DUNGEONS } from '../config/data.js';
import {
  createTopBar,
  createBottomNav,
  createPanel,
  createProgressBar,
  createButton,
  createItemIcon,
  createItemImage,
  createCharacterImage,
  createScrollView,
  createToast,
} from '../display/UIComponents.js';

/* ================================================================
   布局常量
   ================================================================ */
const TOP_BAR_H = 80;
const BOTTOM_NAV_H = 90;
const CHAR_DISPLAY_H = 400;
const STATS_BAR_H = 90;
const PANEL_PAD = 20;
const PANEL_W = SCREEN_W - PANEL_PAD * 2;

const CHAR_CONTENT_H = CHAR_DISPLAY_H - 48; // 减去标题栏
const CHAR_CENTER_X = SCREEN_W / 2;
const CHAR_CENTER_Y = CHAR_CONTENT_H / 2 - 10;

/* ================================================================
   功能按钮定义
   ================================================================ */
const FUNC_CATEGORIES = [
  {
    label: '核心玩法',
    buttons: [
      { icon: '🔥', name: '玄铁熔炉', scene: 'forge' },
      { icon: '⚔️', name: '装备管理', scene: 'equip' },
      { icon: '🔨', name: '淬炼', scene: 'refine' },
    ],
  },
  {
    label: '成长',
    buttons: [
      { icon: '🔄', name: '转生', scene: 'rebirth' },
      { icon: '🐾', name: '伙伴', scene: 'companion' },
      { icon: '🛒', name: '商店', scene: 'shop' },
    ],
  },
  {
    label: '挑战',
    buttons: [
      { icon: '👹', name: '世界BOSS', scene: 'boss' },
      { icon: '🏰', name: '副本', scene: 'battle', action: 'dungeon' },
    ],
  },
  {
    label: '社交',
    buttons: [
      { icon: '🏆', name: '排行榜', scene: 'social' },
      { icon: '💬', name: '聊天', scene: 'chat' },
    ],
  },
  {
    label: '其他',
    buttons: [
      { icon: '📋', name: '每日任务', scene: 'daily' },
      { icon: '🏅', name: '成就', scene: 'achievement' },
    ],
  },
];

/* 按钮样式 */
const BTN_W = 145;
const BTN_H = 130;
const BTN_GAP = 16;
const BTN_ICON_SIZE = 36;
const COLS = 4;
const GRID_PAD_X = 20;
const CAT_HEADER_H = 42;

/* 装备槽位布局（相对角色中心） */
const EQUIP_SLOTS = [
  { key: 'weapon',   dx: -125, dy: -55 },
  { key: 'armor',    dx: -55,  dy: -85 },
  { key: 'helmet',   dx: 0,    dy: -100 },
  { key: 'gloves',   dx: 55,   dy: -85 },
  { key: 'boots',    dx: -55,  dy: 60 },
  { key: 'leggings', dx: 55,   dy: 60 },
  { key: 'ring',     dx: 125,  dy: -55 },
  { key: 'necklace', dx: 0,    dy: 95 },
];

const SLOT_ICONS = {
  weapon: '⚔️', armor: '🛡️', helmet: '⛑️',
  gloves: '🧤', boots: '👢', leggings: '🦿',
  ring: '💍', necklace: '📿',
};

/* ================================================================
   MainScene
   ================================================================ */
export class MainScene {
  constructor(app) {
    this.app = app;
    this.container = new Container();
    this._destroyed = false;

    this._saveToastTimeout = null;
    this._saveToast = null;
    this._particleTick = null;
    this._nav = null;
    this._statsBars = null;
    this._stateListeners = [];
    this._resizeHandler = null;
  }

  /* ===================== 生命周期 ===================== */

  async onEnter() {
    this._buildBackground();
    this._buildTopBar();
    this._buildCharacterDisplay();
    this._buildStatsBar();
    this._buildFunctionGrid();
    this._buildBottomNav();
    this._buildAutoSaveIndicator();
    this._checkOfflineRewards();
    this._bindStateListeners();
    this._bindResize();
  }

  onExit() {
    this._destroyed = true;
    if (this._saveToastTimeout) clearTimeout(this._saveToastTimeout);
    if (this._particleTick) {
      this._particleTick = null;
    }
    this._unbindStateListeners();
    this._unbindResize();
  }

  /* ===================== 背景 ===================== */

  _buildBackground() {
    const bg = new Graphics();
    bg.beginFill(COLORS.BG_DARK);
    bg.drawRect(0, 0, SCREEN_W, SCREEN_H);
    bg.endFill();
    this.container.addChild(bg);
  }

  /* ===================== 顶部信息栏 ===================== */

  _buildTopBar() {
    const topBar = new Container();

    // 背景
    const bg = new Graphics();
    bg.beginFill(COLORS.BG_DARK, 0.95);
    bg.drawRect(0, 0, SCREEN_W, TOP_BAR_H);
    bg.endFill();
    bg.lineStyle(2, COLORS.GOLD, 0.4);
    bg.moveTo(0, TOP_BAR_H);
    bg.lineTo(SCREEN_W, TOP_BAR_H);
    topBar.addChild(bg);

    // 玩家名 + 等级
    const state = game.state.snapshot();
    const nameText = new Text(
      state.displayName,
      { ...FONT.TITLE, fontSize: 22 }
    );
    nameText.anchor.set(0, 0.5);
    nameText.position.set(20, TOP_BAR_H / 2 - 10);
    topBar.addChild(nameText);

    const levelText = new Text(
      `Lv.${state.level}`,
      { ...FONT.BODY, fontSize: 14, fill: '#aaaaaa' }
    );
    levelText.anchor.set(0, 0.5);
    levelText.position.set(20, TOP_BAR_H / 2 + 14);
    topBar.addChild(levelText);

    // 金币
    const goldText = new Text(
      `💰 ${state.gold.toLocaleString()}`,
      { ...FONT.GOLD, fontSize: 18 }
    );
    goldText.anchor.set(0.5, 0.5);
    goldText.position.set(SCREEN_W / 2, TOP_BAR_H / 2);
    topBar.addChild(goldText);

    // 设置按钮
    const settingsBtn = new Container();
    settingsBtn.eventMode = 'static';
    settingsBtn.cursor = 'pointer';

    const sBg = new Graphics();
    sBg.beginFill(COLORS.BG_CARD, 0.8);
    sBg.lineStyle(1, COLORS.GOLD, 0.3);
    sBg.drawRoundedRect(0, 0, 60, 36, 8);
    sBg.endFill();
    settingsBtn.addChild(sBg);

    const sLabel = new Text(
      '⚙️',
      { ...FONT.BODY, fontSize: 20, fill: '#cccccc' }
    );
    sLabel.anchor.set(0.5);
    sLabel.position.set(30, 18);
    settingsBtn.addChild(sLabel);

    settingsBtn.position.set(SCREEN_W - 80, (TOP_BAR_H - 36) / 2);
    settingsBtn.on('pointerdown', () => settingsBtn.scale.set(0.92));
    settingsBtn.on('pointerup', () => {
      settingsBtn.scale.set(1.0);
      this._showToast('设置功能开发中...');
    });
    settingsBtn.on('pointerupoutside', () => settingsBtn.scale.set(1.0));
    topBar.addChild(settingsBtn);

    // 存引用以便更新
    this._topBarName = nameText;
    this._topBarLevel = levelText;
    this._topBarGold = goldText;

    this.container.addChild(topBar);
  }

  /* ===================== 角色展示区 ===================== */

  _buildCharacterDisplay() {
    const panelY = TOP_BAR_H + 10;
    const { container: panel, content } = createPanel(
      PANEL_PAD, panelY, PANEL_W, CHAR_DISPLAY_H, '角色信息'
    );

    // 暗色角色区域背景
    const charBg = new Graphics();
    charBg.beginFill(0x080818, 0.5);
    charBg.drawRoundedRect(10, 10, PANEL_W - 20, CHAR_CONTENT_H - 20, 12);
    charBg.endFill();
    content.addChild(charBg);

    // 粒子效果
    this._buildParticles(content);

    // 职业图标（大）- 优先使用图片
    const state = game.state.snapshot();
    const classData = CLASS_LIST.find(c => c.id === state.classId) || CLASS_LIST[0];

    // 尝试加载角色图片
    createCharacterImage(state.classId, 200, 280).then(charImg => {
      if (this._destroyed) return;
      if (charImg.children.length > 0) {
        charImg.position.set(CHAR_CENTER_X - 100, CHAR_CENTER_Y - 170);
        content.addChild(charImg);
      } else {
        // 回退到emoji
        const charIcon = new Text(classData.icon, { fontSize: 120 });
        charIcon.anchor.set(0.5);
        charIcon.position.set(CHAR_CENTER_X, CHAR_CENTER_Y - 30);
        content.addChild(charIcon);
      }
    });

    // 装备槽位
    const equipped = (state.equipment || []).filter(e => e.equipped);
    EQUIP_SLOTS.forEach(({ key, dx, dy }) => {
      const item = equipped.find(e => e.slot === key);
      const slotX = CHAR_CENTER_X + dx - 24;
      const slotY = CHAR_CENTER_Y + dy - 24;

      if (item) {
        // 异步加载装备图片
        createItemImage(
          { icon: item.icon, quality: item.quality, refineLevel: item.refineLevel },
          48
        ).then(icon => {
          if (this._destroyed) return;
          icon.position.set(slotX, slotY);
          content.addChild(icon);
        });
      } else {
        const emptySlot = new Graphics();
        emptySlot.beginFill(0x111128, 0.6);
        emptySlot.lineStyle(1, 0x333355, 0.3);
        emptySlot.drawRoundedRect(slotX, slotY, 48, 48, 6);
        emptySlot.endFill();
        content.addChild(emptySlot);

        const slotIcon = new Text(
          SLOT_ICONS[key] || '?',
          { fontSize: 18 }
        );
        slotIcon.anchor.set(0.5);
        slotIcon.position.set(slotX + 24, slotY + 24);
        slotIcon.alpha = 0.25;
        content.addChild(slotIcon);
      }
    });

    // 职业名 + 元素
    const elementData = ELEMENTS[state.element] || ELEMENTS.fire;
    const infoLine = new Text(
      `${classData.icon} ${classData.name}  ${elementData.icon}${elementData.name}`,
      { ...FONT.SUBTITLE, fontSize: 18, fill: '#cccccc' }
    );
    infoLine.anchor.set(0.5, 0);
    infoLine.position.set(CHAR_CENTER_X, CHAR_CENTER_Y + 90);
    content.addChild(infoLine);

    // 战力（大金字）
    const powerNum = new Text(
      `战力 ${state.power.toLocaleString()}`,
      { ...FONT.GOLD, fontSize: 32 }
    );
    powerNum.anchor.set(0.5, 0);
    powerNum.position.set(CHAR_CENTER_X, CHAR_CENTER_Y + 120);
    content.addChild(powerNum);

    this.container.addChild(panel);
  }

  /* ===================== 粒子效果 ===================== */

  _buildParticles(parent) {
    const particles = [];
    const PARTICLE_COUNT = 18;
    const areaX = 30;
    const areaY = 30;
    const areaW = PANEL_W - 60;
    const areaH = CHAR_CONTENT_H - 60;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const dot = new Graphics();
      const size = 1.5 + Math.random() * 2;
      const gold = Math.random() > 0.5;
      dot.beginFill(gold ? COLORS.GOLD : 0x4488ff, 0.3 + Math.random() * 0.4);
      dot.drawCircle(0, 0, size);
      dot.endFill();

      dot.x = areaX + Math.random() * areaW;
      dot.y = areaY + Math.random() * areaH;
      dot._vy = -(0.15 + Math.random() * 0.35);
      dot._life = Math.random();
      parent.addChild(dot);
      particles.push(dot);
    }

    const tick = () => {
      if (this._particleTick !== tick) return;
      for (const p of particles) {
        p.y += p._vy;
        p._life += 0.003;
        p.alpha = (0.2 + Math.sin(p._life * Math.PI) * 0.5);
        if (p.y < areaY - 10) {
          p.y = areaY + areaH + 10;
          p.x = areaX + Math.random() * areaW;
          p._life = 0;
        }
      }
      requestAnimationFrame(tick);
    };
    this._particleTick = tick;
    requestAnimationFrame(tick);
  }

  /* ===================== 属性栏 ===================== */

  _buildStatsBar() {
    const state = game.state.snapshot();
    const y = TOP_BAR_H + 10 + CHAR_DISPLAY_H + 8;

    const hpBar = createProgressBar(PANEL_W - 160, 22, state.hp, state.maxHp, COLORS.RED);
    hpBar.container.position.set(PANEL_PAD + 70, y + 4);

    const qiBar = createProgressBar(PANEL_W - 160, 22, state.qi, state.maxQi, COLORS.BLUE);
    qiBar.container.position.set(PANEL_PAD + 70, y + 34);

    const expBar = createProgressBar(PANEL_W - 160, 22, state.exp, state.expNext, COLORS.PURPLE);
    expBar.container.position.set(PANEL_PAD + 70, y + 64);

    // 标签
    const makeLabel = (text, color, yPos) => {
      const t = new Text(text, { ...FONT.BODY, fontSize: 13, fill: color });
      t.anchor.set(0, 0.5);
      t.position.set(PANEL_PAD + 8, yPos);
      return t;
    };

    this.container.addChild(makeLabel('HP', '#ff4444', y + 15));
    this.container.addChild(hpBar.container);
    this.container.addChild(makeLabel('灵气', '#4488ff', y + 45));
    this.container.addChild(qiBar.container);
    this.container.addChild(makeLabel('EXP', '#aa44ff', y + 75));
    this.container.addChild(expBar.container);

    this._statsBars = { hp: hpBar, qi: qiBar, exp: expBar };
  }

  /* ===================== 功能网格 ===================== */

  _buildFunctionGrid() {
    const gridY = TOP_BAR_H + 10 + CHAR_DISPLAY_H + 8 + STATS_BAR_H + 8;
    const gridH = SCREEN_H - gridY - BOTTOM_NAV_H - 4;
    const scrollW = SCREEN_W;

    const { container: scrollView, content } = createScrollView(scrollW, gridH);
    scrollView.position.set(0, gridY);

    // 整体内容容器（带左右内边距）
    const inner = new Container();
    inner.x = GRID_PAD_X;
    content.addChild(inner);

    let cursorY = 8;
    const innerW = scrollW - GRID_PAD_X * 2;

    FUNC_CATEGORIES.forEach(cat => {
      // 分类标题
      const header = new Container();

      const hBar = new Graphics();
      hBar.beginFill(COLORS.GOLD, 0.1);
      hBar.drawRoundedRect(0, 0, innerW, CAT_HEADER_H, 8);
      hBar.endFill();
      header.addChild(hBar);

      const hLine = new Graphics();
      hLine.lineStyle(2, COLORS.GOLD, 0.3);
      hLine.moveTo(0, CAT_HEADER_H - 1);
      hLine.lineTo(innerW, CAT_HEADER_H - 1);
      header.addChild(hLine);

      const hText = new Text(
        cat.label,
        { ...FONT.SUBTITLE, fontSize: 16, fill: '#ffc832', fontWeight: 'bold' }
      );
      hText.anchor.set(0, 0.5);
      hText.position.set(14, CAT_HEADER_H / 2);
      header.addChild(hText);

      header.position.set(0, cursorY);
      inner.addChild(header);
      cursorY += CAT_HEADER_H + 10;

      // 按钮行
      const rows = Math.ceil(cat.buttons.length / COLS);
      cat.buttons.forEach((btn, idx) => {
        const col = idx % COLS;
        const row = Math.floor(idx / COLS);
        const bx = col * (BTN_W + BTN_GAP);
        const by = cursorY + row * (BTN_H + BTN_GAP);

        const btnContainer = this._createGridButton(btn);
        btnContainer.position.set(bx, by);
        inner.addChild(btnContainer);
      });

      cursorY += rows * (BTN_H + BTN_GAP) + 14;
    });

    this.container.addChild(scrollView);
  }

  /* ===================== 网格按钮 ===================== */

  _createGridButton(btn) {
    const container = new Container();
    container.eventMode = 'static';
    container.cursor = 'pointer';

    // 背景
    const bg = new Graphics();
    bg.beginFill(COLORS.BG_CARD, 0.85);
    bg.lineStyle(1, 0x2a2a4a, 0.5);
    bg.drawRoundedRect(0, 0, BTN_W, BTN_H, 12);
    bg.endFill();

    // 顶部高光
    const hl = new Graphics();
    hl.beginFill(0xffffff, 0.03);
    hl.drawRoundedRect(1, 1, BTN_W - 2, BTN_H * 0.35, 12);
    hl.endFill();

    // 图标
    const icon = new Text(btn.icon, { fontSize: BTN_ICON_SIZE });
    icon.anchor.set(0.5);
    icon.position.set(BTN_W / 2, BTN_H * 0.38);

    // 文字标签
    const label = new Text(
      btn.name,
      { ...FONT.BODY, fontSize: 13, fill: '#cccccc', align: 'center' }
    );
    label.anchor.set(0.5, 0);
    label.position.set(BTN_W / 2, BTN_H * 0.68);

    container.addChild(bg, hl, icon, label);

    // 交互
    container.on('pointerdown', () => {
      container.scale.set(0.92);
      bg.tint = 0xaaaaaa;
    });
    container.on('pointerup', () => {
      container.scale.set(1.0);
      bg.tint = 0xffffff;
      if (btn.action === 'dungeon') {
        this._showDungeonSelect();
        return;
      }
      game.scene.goto(btn.scene);
    });
    container.on('pointerupoutside', () => {
      container.scale.set(1.0);
      bg.tint = 0xffffff;
    });

    return container;
  }

  /* ===================== 底部导航 ===================== */

  _buildBottomNav() {
    this._nav = createBottomNav('home');
    this._nav.onTabChange((tabId) => {
      const sceneMap = { home: 'main', forge: 'forge', equip: 'equip', rank: 'social', daily: 'daily' };
      const target = sceneMap[tabId] || 'main';
      if (target !== 'main') {
        game.scene.goto(target);
      }
    });
    this.container.addChild(this._nav.container);
  }

  /* ===================== 自动保存提示 ===================== */

  _buildAutoSaveIndicator() {
    this._stateListeners.push(
      game.events.on('save:success', () => {
        this._showSaveToast('✅ 已保存', '#44ff88');
      })
    );
    this._stateListeners.push(
      game.events.on('save:failed', (msg) => {
        this._showSaveToast(`⚠️ ${msg || '存档失败'}`, '#ff6666');
      })
    );
  }

  _showSaveToast(text = '✅ 已保存', color = '#44ff88') {
    if (this._saveToast) {
      this.container.removeChild(this._saveToast);
      this._saveToast.destroy({ children: true });
      this._saveToast = null;
    }
    if (this._saveToastTimeout) {
      clearTimeout(this._saveToastTimeout);
    }

    const toast = createToast(text, 1500);
    toast.y = 100;
    this.container.addChild(toast);
    this._saveToast = toast;

    this._saveToastTimeout = setTimeout(() => {
      if (this._saveToast === toast) {
        this._saveToast = null;
      }
      this._saveToastTimeout = null;
    }, 2000);
  }

  /* ===================== 离线奖励 ===================== */

  _checkOfflineRewards() {
    game.state.refreshDaily();
    // 口径见 docs/02 §24.4：离线效率 = 在线效率 × 25%，上限 8 小时，不足 5 分钟不结算
    const rewards = game.state.getOfflineRewards();
    if (!rewards) return;
    if (rewards.gold <= 0 && rewards.exp <= 0) return;
    this._showOfflinePopup(rewards.gold, rewards.exp);
  }

  _showOfflinePopup(gold, exp) {
    const overlay = new Container();

    // 遮罩
    const mask = new Graphics();
    mask.beginFill(0x000000, 0.7);
    mask.drawRect(0, 0, SCREEN_W, SCREEN_H);
    mask.endFill();
    overlay.addChild(mask);

    // 弹窗
    const POPUP_W = 500;
    const POPUP_H = 420;
    const px = (SCREEN_W - POPUP_W) / 2;
    const py = (SCREEN_H - POPUP_H) / 2;
    const { container: popup, content } = createPanel(px, py, POPUP_W, POPUP_H, '离线奖励');
    overlay.addChild(popup);

    // 奖励图标
    const rewardIcon = new Text('🎁', { fontSize: 64 });
    rewardIcon.anchor.set(0.5, 0);
    rewardIcon.position.set(POPUP_W / 2, 30);
    content.addChild(rewardIcon);

    // 说明文字
    const desc = new Text(
      '欢迎回来！这是您离线期间获得的奖励：',
      { ...FONT.BODY, fontSize: 16, fill: '#cccccc', align: 'center', wordWrap: true, wordWrapWidth: POPUP_W - 60 }
    );
    desc.anchor.set(0.5, 0);
    desc.position.set(POPUP_W / 2, 110);
    content.addChild(desc);

    // 金币
    const goldLine = new Text(
      `💰 金币 +${gold.toLocaleString()}`,
      { ...FONT.GOLD, fontSize: 22 }
    );
    goldLine.anchor.set(0.5, 0);
    goldLine.position.set(POPUP_W / 2, 170);
    content.addChild(goldLine);

    // 经验
    const expLine = new Text(
      `✨ 经验 +${exp.toLocaleString()}`,
      { ...FONT.BODY, fontSize: 20, fill: '#aa44ff' }
    );
    expLine.anchor.set(0.5, 0);
    expLine.position.set(POPUP_W / 2, 210);
    content.addChild(expLine);

    // 领取按钮
    const claimBtn = createButton('领取奖励', 260, 56, {
      bg: 0x332200,
      border: COLORS.GOLD,
      textColor: '#ffc832',
      fontSize: 22,
    });
    claimBtn.container.position.set((POPUP_W - 260) / 2, 290);
    content.addChild(claimBtn.container);

    claimBtn.onClick(() => {
      game.state.addGold(gold);
      game.state.addExp(exp);
      // 领取后重置离线计时，避免重复结算
      game.state.clearOfflineTimer();
      this.container.removeChild(overlay);
      overlay.destroy({ children: true });
      this._showToast(`获得 ${gold} 金币，${exp} 经验！`);
    });

    // 点击遮罩关闭（不给奖励）
    mask.eventMode = 'static';
    mask.cursor = 'pointer';
    mask.on('pointerup', () => {
      this.container.removeChild(overlay);
      overlay.destroy({ children: true });
    });

    this.container.addChild(overlay);
  }

  /* ===================== 副本选择 ===================== */

  _showDungeonSelect() {
    game.state.refreshDaily();
    const level = game.state.get('level') || 1;

    const overlay = new Container();

    const mask = new Graphics();
    mask.beginFill(0x000000, 0.75);
    mask.drawRect(0, 0, SCREEN_W, SCREEN_H);
    mask.endFill();
    mask.eventMode = 'static';
    overlay.addChild(mask);

    const POPUP_W = 620;
    const POPUP_H = 640;
    const px = (SCREEN_W - POPUP_W) / 2;
    const py = (SCREEN_H - POPUP_H) / 2;
    const { container: popup, content } = createPanel(px, py, POPUP_W, POPUP_H, '选择副本');
    overlay.addChild(popup);

    DUNGEONS.forEach((d, i) => {
      const left = game.state.getDungeonRunsLeft(d.id, d.dailyLimit);
      const locked = level < (d.level || 1);
      const exhausted = !locked && left <= 0;

      const row = new Container();
      row.position.set(16, 16 + i * 118);

      const bg = new Graphics();
      bg.beginFill(COLORS.BG_CARD, locked || exhausted ? 0.35 : 0.9);
      bg.lineStyle(1, locked || exhausted ? 0x333355 : COLORS.GOLD, 0.6);
      bg.drawRoundedRect(0, 0, POPUP_W - 60, 104, 12);
      bg.endFill();
      row.addChild(bg);

      const nameText = new Text(
        `${d.icon} ${d.name}`,
        { ...FONT.SUBTITLE, fontSize: 20, fill: locked ? '#777777' : '#ffc832', fontWeight: 'bold' }
      );
      nameText.position.set(16, 12);
      row.addChild(nameText);

      const needText = new Text(
        `建议等级 Lv.${d.level}　·　今日剩余 ${Number.isFinite(left) ? `${left}/${d.dailyLimit}` : '不限'}`,
        { ...FONT.BODY, fontSize: 14, fill: locked ? '#886666' : '#aaaaaa' }
      );
      needText.position.set(16, 44);
      row.addChild(needText);

      const descText = new Text(
        exhausted ? '今日次数已用完' : d.desc,
        { ...FONT.BODY, fontSize: 13, fill: exhausted ? '#ff6666' : '#888888' }
      );
      descText.position.set(16, 68);
      row.addChild(descText);

      if (!locked && !exhausted) {
        row.eventMode = 'static';
        row.cursor = 'pointer';
        row.on('pointerup', () => {
          this.container.removeChild(overlay);
          overlay.destroy({ children: true });
          game.scene.goto('battle', { type: 'dungeon', dungeonId: d.id });
        });
      }

      content.addChild(row);
    });

    const closeBtn = createButton('取消', 200, 52, {
      bg: COLORS.BG_CARD,
      border: COLORS.GOLD,
      textColor: '#ffc832',
      fontSize: 18,
    });
    closeBtn.container.position.set((POPUP_W - 200) / 2, POPUP_H - 90);
    content.addChild(closeBtn.container);
    closeBtn.onClick(() => {
      this.container.removeChild(overlay);
      overlay.destroy({ children: true });
    });

    this.container.addChild(overlay);
  }

  /* ===================== 事件监听 ===================== */

  _bindStateListeners() {
    const refreshStats = () => this._refreshStats();
    this._stateListeners.push(
      game.events.on('state:hp', refreshStats),
      game.events.on('state:maxHp', refreshStats),
      game.events.on('state:qi', refreshStats),
      game.events.on('state:maxQi', refreshStats),
      game.events.on('state:exp', refreshStats),
      game.events.on('state:expNext', refreshStats),
      game.events.on('state:gold', () => this._refreshGold()),
      game.events.on('state:level', () => this._refreshLevel())
    );
  }

  _unbindStateListeners() {
    this._stateListeners.forEach(fn => {
      if (typeof fn === 'function') fn();
    });
    this._stateListeners = [];
  }

  _bindResize() {
    this._resizeHandler = () => this._onResize();
    window.addEventListener('resize', this._resizeHandler);
  }

  _unbindResize() {
    if (this._resizeHandler) {
      window.removeEventListener('resize', this._resizeHandler);
      this._resizeHandler = null;
    }
  }

  _onResize() {
    // PixiJS autoDensity handles most of it
    if (this.app.renderer) {
      this.app.renderer.resize(SCREEN_W, SCREEN_H);
    }
  }

  /* ===================== 刷新 UI ===================== */

  _refreshStats() {
    if (!this._statsBars) return;
    const s = game.state.snapshot();
    this._statsBars.hp.setValue(s.hp, s.maxHp);
    this._statsBars.qi.setValue(s.qi, s.maxQi);
    this._statsBars.exp.setValue(s.exp, s.expNext);
  }

  _refreshGold() {
    if (this._topBarGold) {
      const gold = game.state.get('gold');
      this._topBarGold.text = `💰 ${(gold ?? 0).toLocaleString()}`;
    }
  }

  _refreshLevel() {
    const lv = game.state.get('level');
    if (this._topBarLevel) {
      this._topBarLevel.text = `Lv.${lv}`;
    }
  }

  /* ===================== Toast ===================== */

  _showToast(msg) {
    const toast = createToast(msg, 2000);
    toast.y = SCREEN_H / 2;
    this.container.addChild(toast);
  }
}
