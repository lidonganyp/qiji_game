/**
 * 世界BOSS挑战场景 - 玄铁战纪
 * BOSS列表 + HP共享 + 详细弹窗 + 掉落预览
 */
import { Container, Graphics, Text, Sprite } from 'pixi.js';
import { game } from '../main.js';
import { COLORS, FONT, SCREEN_W, SCREEN_H, QUALITY } from '../config/constants.js';
import { WORLD_BOSSES, ELEMENTS } from '../config/data.js';
import { BOSS_IMAGES } from '../config/assets.js';
import { assetLoader } from '../core/AssetLoader.js';
import {
  createTopBar,
  createBottomNav,
  createPanel,
  createButton,
  createProgressBar,
  createScrollView,
  createItemIcon,
  createToast,
} from '../display/UIComponents.js';

/* ================================================================
   Layout constants
   ================================================================ */
const TOP_BAR_H = 80;
const BOTTOM_NAV_H = 90;
const CARD_W = SCREEN_W - 40;
const CARD_H = 220;
const CARD_GAP = 14;
const CARD_MARGIN_X = 20;

// 底部导航 tab → 场景名
const TAB_SCENES = {
  home: 'main',
  forge: 'forge',
  equip: 'equip',
  rank: 'social',
  daily: 'daily',
};

/* ================================================================
   BossScene
   ================================================================ */
export class BossScene {
  constructor(app) {
    this.app = app;
    this.container = new Container();

    this._scroll = null;
    this._bossCards = [];
    this._bossHpBars = [];
    this._overlay = null;
    this._timeouts = [];
    this._listeners = [];
  }

  /* ===================== Lifecycle ===================== */

  async onEnter() {
    this._buildBackground();
    this._buildTopBar();
    this._buildBossList();
    this._buildBottomNav();
    this._bindListeners();
  }

  onExit() {
    this._timeouts.forEach(clearTimeout);
    this._timeouts = [];
    this._unbindListeners();
    this._removeOverlay();
  }

  /* ===================== Background ===================== */

  _buildBackground() {
    const bg = new Graphics();
    bg.beginFill(COLORS.BG_DARK);
    bg.drawRect(0, 0, SCREEN_W, SCREEN_H);
    bg.endFill();
    this.container.addChild(bg);

    // Atmospheric glow
    const glow = new Graphics();
    glow.beginFill(0x2a0a1a, 0.2);
    glow.drawEllipse(SCREEN_W / 2, 300, 400, 200);
    glow.endFill();
    this.container.addChild(glow);
  }

  /* ===================== Top Bar ===================== */

  _buildTopBar() {
    const topBar = createTopBar('世界BOSS', true);
    topBar.onBack(() => game.scene.back());
    this.container.addChild(topBar.container);
  }

  /* ===================== Boss List ===================== */

  _buildBossList() {
    const scrollY = TOP_BAR_H + 8;
    const scrollH = SCREEN_H - scrollY - BOTTOM_NAV_H - 8;
    const { container: scrollView, content } = createScrollView(SCREEN_W, scrollH);
    scrollView.position.set(0, scrollY);
    this._scroll = scrollView;

    const inner = new Container();
    inner.x = CARD_MARGIN_X;
    content.addChild(inner);

    let cursorY = 8;

    WORLD_BOSSES.forEach((boss, index) => {
      const card = this._createBossCard(boss, index);
      card.position.set(0, cursorY);
      inner.addChild(card);
      cursorY += CARD_H + CARD_GAP;
    });

    this.container.addChild(scrollView);
  }

  /* ===================== Boss Icon ===================== */

  /**
   * BOSS 图标：优先使用 BOSS_IMAGES[boss.id]，取不到或加载失败时回退 emoji
   * @returns {Container} 以中心为锚点的容器
   */
  _createBossIcon(boss, size, isLocked) {
    const holder = new Container();

    const emoji = new Text(boss.icon || '👹', {
      fontSize: size,
      fill: isLocked ? '#444444' : '#ffffff',
    });
    emoji.anchor.set(0.5);
    holder.addChild(emoji);

    const path = BOSS_IMAGES[boss.id];
    if (!path) return holder;

    const applyTexture = (texture) => {
      if (!texture || holder.destroyed) return;
      const sprite = new Sprite(texture);
      sprite.anchor.set(0.5);
      const maxSide = Math.max(texture.width || 1, texture.height || 1);
      sprite.scale.set(size / maxSide);
      if (isLocked) sprite.tint = 0x444444;
      holder.removeChild(emoji);
      emoji.destroy();
      holder.addChild(sprite);
    };

    if (assetLoader.isLoaded(path)) {
      applyTexture(assetLoader.getTexture(path));
    } else {
      assetLoader.loadTexture(path).then(applyTexture).catch(() => {});
    }

    return holder;
  }

  /* ===================== Boss Card ===================== */

  _createBossCard(boss, index) {
    const card = new Container();

    const playerLevel = game.state.get('level');
    const isLocked = playerLevel < boss.level;
    const element = ELEMENTS[boss.element] || {};
    const weaknessKey = element.weak;
    const weakness = weaknessKey ? ELEMENTS[weaknessKey] : null;

    // Card background
    const bg = new Graphics();
    bg.beginFill(COLORS.BG_CARD, 0.85);
    bg.lineStyle(2, isLocked ? 0x333333 : COLORS.GOLD, isLocked ? 0.3 : 0.6);
    bg.drawRoundedRect(0, 0, CARD_W, CARD_H, 12);
    bg.endFill();
    card.addChild(bg);

    // Locked overlay
    if (isLocked) {
      const lockOverlay = new Graphics();
      lockOverlay.beginFill(0x000000, 0.5);
      lockOverlay.drawRoundedRect(0, 0, CARD_W, CARD_H, 12);
      lockOverlay.endFill();
      card.addChild(lockOverlay);
    }

    // Boss icon（优先 BOSS_IMAGES 图片，回退 emoji）
    const bossIcon = this._createBossIcon(boss, 56, isLocked);
    bossIcon.position.set(20 + 28, 55);
    card.addChild(bossIcon);

    // Boss name + level
    const nameText = new Text(boss.name, {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 22,
      fill: isLocked ? '#666666' : '#ffc832',
      fontWeight: 'bold',
    });
    nameText.position.set(90, 18);
    card.addChild(nameText);

    const levelReq = new Text(
      `需求等级: Lv.${boss.level}`,
      {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: 13,
        fill: isLocked ? '#ff4444' : '#888888',
      }
    );
    levelReq.position.set(90, 46);
    card.addChild(levelReq);

    // Element icon + weakness hint
    const elemText = new Text(
      `${element.icon || '?'} ${element.name || '?'}系  ${weakness ? `弱点: ${weakness.icon}${weakness.name}` : ''}`,
      {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: 13,
        fill: '#aaaaaa',
      }
    );
    elemText.position.set(90, 66);
    card.addChild(elemText);

    // Boss stats line
    const statsText = new Text(
      `攻击 ${boss.atk}  |  防御 ${boss.def}  |  HP ${this._formatNumber(boss.hp)}`,
      {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: 12,
        fill: '#888888',
      }
    );
    statsText.position.set(20, 96);
    card.addChild(statsText);

    // Shared HP bar
    const bossDamage = game.state.get('bossDamage') || {};
    const damage = bossDamage[boss.id] || 0;
    const currentHp = Math.max(0, boss.hp - damage);
    const hpRatio = currentHp / boss.hp;

    const hpBar = createProgressBar(CARD_W - 40, 20, currentHp, boss.hp, COLORS.RED);
    hpBar.container.position.set(20, 118);
    card.addChild(hpBar.container);
    this._bossHpBars.push({ bar: hpBar, bossId: boss.id, maxHp: boss.hp });

    // HP percentage text
    const hpPctText = new Text(
      `${Math.floor(hpRatio * 100)}%`,
      {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: 11,
        fill: hpRatio > 0.5 ? '#44ff88' : hpRatio > 0.2 ? '#ffaa44' : '#ff4444',
        fontWeight: 'bold',
      }
    );
    hpPctText.anchor.set(1, 0);
    hpPctText.position.set(CARD_W - 24, 102);
    card.addChild(hpPctText);

    // Loot preview
    const rewards = boss.rewards;
    const qualityColor = QUALITY[rewards.dropQuality]?.color || COLORS.WHITE;
    const qualityLabel = QUALITY[rewards.dropQuality]?.label || '?';
    const lootPreview = new Text(
      `💰 ${this._formatNumber(rewards.gold)}  📈 ${this._formatNumber(rewards.exp)}  🎁 掉落: ${qualityLabel}`,
      {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: 12,
        fill: '#aaaaaa',
      }
    );
    lootPreview.position.set(20, 146);
    card.addChild(lootPreview);

    // Quality badge on loot
    const qualityBadge = new Graphics();
    qualityBadge.beginFill(qualityColor, 0.3);
    qualityBadge.drawRoundedRect(
      20 + lootPreview.width + 10, 146, 4, 14, 2
    );
    qualityBadge.endFill();
    card.addChild(qualityBadge);

    // Challenge button
    const btnLabel = isLocked ? '🔒 等级不足' : '⚔️ 挑战';
    const btn = createButton(btnLabel, 140, 44, {
      bg: isLocked ? 0x222222 : 0x223300,
      border: isLocked ? 0x444444 : COLORS.GOLD,
      textColor: isLocked ? '#666666' : '#ffc832',
      fontSize: 16,
    });
    btn.container.position.set(CARD_W - 160, 170);
    btn.onClick(() => {
      if (isLocked) {
        this.container.addChild(createToast(`需要达到 Lv.${boss.level} 才能挑战`));
        return;
      }
      this._challengeBoss(boss);
    });
    card.addChild(btn.container);

    // Detail tap area
    card.eventMode = 'static';
    card.cursor = 'pointer';
    card.on('pointerup', (e) => {
      // Don't open detail if clicking the button area
      const local = e.getLocalPosition(card);
      if (local.x > CARD_W - 170 && local.y > 160) return;
      this._showBossDetail(boss);
    });

    return card;
  }

  /* ===================== Challenge Boss ===================== */

  _challengeBoss(boss) {
    // 记录一次挑战（每日任务 bossTry 口径）
    game.state.recordBossTry();

    // 同时写入 currentBoss（供 BattleScene 的兜底读取）并把参数显式传给战斗场景
    game.state.update({
      currentBoss: {
        id: boss.id,
        name: boss.name,
        icon: boss.icon,
        hp: boss.hp,
        atk: boss.atk,
        def: boss.def,
        element: boss.element,
        rewards: boss.rewards,
      },
    });
    game.scene.goto('battle', { type: 'boss', bossId: boss.id });
  }

  /* ===================== Boss Detail Popup ===================== */

  _showBossDetail(boss) {
    this._removeOverlay();

    const overlay = new Container();

    // Mask
    const mask = new Graphics();
    mask.beginFill(0x000000, 0.7);
    mask.drawRect(0, 0, SCREEN_W, SCREEN_H);
    mask.endFill();
    mask.eventMode = 'static';
    mask.cursor = 'pointer';
    mask.on('pointerup', () => this._removeOverlay());
    overlay.addChild(mask);

    // Panel
    const PANEL_W = SCREEN_W - 60;
    const PANEL_H = 680;
    const px = 30;
    const py = (SCREEN_H - PANEL_H) / 2;

    const panel = new Graphics();
    panel.beginFill(COLORS.BG_PANEL, 0.95);
    panel.lineStyle(2, COLORS.GOLD, 0.8);
    panel.drawRoundedRect(px, py, PANEL_W, PANEL_H, 16);
    panel.endFill();
    overlay.addChild(panel);

    // Close button
    const closeBtn = new Text('✕', {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 28,
      fill: '#888888',
    });
    closeBtn.anchor.set(0.5);
    closeBtn.position.set(px + PANEL_W - 25, py + 20);
    closeBtn.eventMode = 'static';
    closeBtn.cursor = 'pointer';
    closeBtn.on('pointerup', () => this._removeOverlay());
    overlay.addChild(closeBtn);

    const element = ELEMENTS[boss.element] || {};
    const weaknessKey = element.weak;
    const weakness = weaknessKey ? ELEMENTS[weaknessKey] : null;

    // Boss icon（优先 BOSS_IMAGES 图片，回退 emoji）
    const icon = this._createBossIcon(boss, 72, false);
    icon.position.set(SCREEN_W / 2, py + 20 + 36);
    overlay.addChild(icon);

    // Name
    const name = new Text(boss.name, {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 26,
      fill: '#ffc832',
      fontWeight: 'bold',
    });
    name.anchor.set(0.5, 0);
    name.position.set(SCREEN_W / 2, py + 100);
    overlay.addChild(name);

    // Element info
    const elemInfo = new Text(
      `元素: ${element.icon || '?'} ${element.name || '?'}   弱点: ${weakness ? `${weakness.icon} ${weakness.name}` : '无'}`,
      {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: 16,
        fill: '#cccccc',
      }
    );
    elemInfo.anchor.set(0.5, 0);
    elemInfo.position.set(SCREEN_W / 2, py + 138);
    overlay.addChild(elemInfo);

    // Divider
    const divider = new Graphics();
    divider.lineStyle(1, COLORS.GOLD, 0.3);
    divider.moveTo(px + 20, py + 168);
    divider.lineTo(px + PANEL_W - 20, py + 168);
    overlay.addChild(divider);

    // Full stats
    let infoY = py + 180;
    const bossDamage = game.state.get('bossDamage') || {};
    const damage = bossDamage[boss.id] || 0;
    const currentHp = Math.max(0, boss.hp - damage);

    const statLines = [
      `需求等级: Lv.${boss.level}`,
      `攻击力: ${boss.atk}`,
      `防御力: ${boss.def}`,
      `总HP: ${this._formatNumber(boss.hp)}`,
      `当前HP: ${this._formatNumber(currentHp)} (${Math.floor(currentHp / boss.hp * 100)}%)`,
    ];

    statLines.forEach(line => {
      const t = new Text(line, {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: 16,
        fill: '#cccccc',
      });
      t.position.set(px + 30, infoY);
      overlay.addChild(t);
      infoY += 28;
    });

    // Divider
    const divider2 = new Graphics();
    divider2.lineStyle(1, COLORS.GOLD, 0.2);
    divider2.moveTo(px + 20, infoY + 6);
    divider2.lineTo(px + PANEL_W - 20, infoY + 6);
    overlay.addChild(divider2);
    infoY += 20;

    // Drop table header
    const dropTitle = new Text('🎁 掉落表', {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 18,
      fill: '#ffc832',
      fontWeight: 'bold',
    });
    dropTitle.position.set(px + 30, infoY);
    overlay.addChild(dropTitle);
    infoY += 32;

    const rewards = boss.rewards;
    const drops = [
      `💰 金币: ${this._formatNumber(rewards.gold)}`,
      `📈 经验: ${this._formatNumber(rewards.exp)}`,
      `🎁 装备品质: ${QUALITY[rewards.dropQuality]?.label || '?'}及以上`,
    ];

    drops.forEach(drop => {
      const t = new Text(drop, {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: 15,
        fill: '#aaaaaa',
      });
      t.position.set(px + 40, infoY);
      overlay.addChild(t);
      infoY += 26;
    });

    // Challenge button at bottom
    const playerLevel = game.state.get('level');
    const isLocked = playerLevel < boss.level;

    const challengeBtn = createButton(
      isLocked ? `🔒 需要 Lv.${boss.level}` : '⚔️ 前往挑战',
      PANEL_W - 60, 56,
      {
        bg: isLocked ? 0x222222 : 0x223300,
        border: isLocked ? 0x444444 : COLORS.GOLD,
        textColor: isLocked ? '#666666' : '#ffc832',
        fontSize: 20,
      }
    );
    challengeBtn.container.position.set(px + 30, py + PANEL_H - 76);
    challengeBtn.onClick(() => {
      if (isLocked) {
        this.container.addChild(createToast(`需要达到 Lv.${boss.level}`));
        return;
      }
      this._removeOverlay();
      this._challengeBoss(boss);
    });
    overlay.addChild(challengeBtn.container);

    this._overlay = overlay;
    this.container.addChild(overlay);
  }

  /* ===================== Bottom Nav ===================== */

  _buildBottomNav() {
    const nav = createBottomNav('daily');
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
        p.catch(err => console.warn('[BossScene] 场景跳转失败：', err));
      }
    } catch (e) {
      console.warn('[BossScene] 场景跳转失败：', e);
    }
  }

  _isSceneRegistered(name) {
    const scenes = game.scene && game.scene._scenes;
    if (scenes && typeof scenes.has === 'function') return scenes.has(name);
    // 无法确认注册表时按已注册处理，由 SceneManager 自行兜底
    return true;
  }

  /* ===================== Event Listeners ===================== */

  _bindListeners() {
    // Update HP bars when bossDamage changes
    const unsub = game.events.on('state:bossDamage', () => this._refreshBossHp());
    this._listeners.push(unsub);
  }

  _unbindListeners() {
    this._listeners.forEach(fn => { if (typeof fn === 'function') fn(); });
    this._listeners = [];
  }

  _refreshBossHp() {
    const bossDamage = game.state.get('bossDamage') || {};
    this._bossHpBars.forEach(({ bar, bossId, maxHp }) => {
      const damage = bossDamage[bossId] || 0;
      const currentHp = Math.max(0, maxHp - damage);
      bar.setValue(currentHp, maxHp);
    });
  }

  /* ===================== Helpers ===================== */

  _removeOverlay() {
    if (this._overlay) {
      if (this._overlay.parent) {
        this._overlay.parent.removeChild(this._overlay);
      }
      this._overlay.destroy({ children: true });
      this._overlay = null;
    }
  }

  _formatNumber(n) {
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
    return `${n}`;
  }
}
