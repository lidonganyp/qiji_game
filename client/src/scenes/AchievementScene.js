/**
 * 成就场景 - 玄铁战纪
 * 成就列表（图标/名称/描述/进度/奖励）+ 领取 + 底部导航
 * 画布 750x1334 竖屏
 */
import { Container, Graphics, Text } from 'pixi.js';
import { game } from '../main.js';
import { COLORS, FONT, SCREEN_W, SCREEN_H } from '../config/constants.js';
import { MATERIALS, PETS, MOUNTS } from '../config/data.js';
import {
  createTopBar,
  createBottomNav,
  createCard,
  createButton,
  createProgressBar,
  createScrollView,
  createToast,
} from '../display/UIComponents.js';

/* ================================================================
   布局常量
   ================================================================ */
const TOP_BAR_H = 80;
const BOTTOM_NAV_H = 90;
const SUMMARY_H = 56;
const CONTENT_Y = TOP_BAR_H + SUMMARY_H;
const LIST_H = SCREEN_H - CONTENT_Y - BOTTOM_NAV_H;

const CARD_X = 20;
const CARD_W = SCREEN_W - CARD_X * 2;
const CARD_H = 136;
const CARD_GAP = 12;
const ICON_BOX = 64;
const TEXT_X = 14 + ICON_BOX + 14;
const BAR_W = 360;
const BTN_W = 112;
const BTN_H = 44;

/** 奖励文本：💰 金币 x100　👾 黑晶魔灵 */
function formatRewards(rewards = {}) {
  const parts = [];
  if (rewards.gold) parts.push(`💰 金币 x${rewards.gold}`);
  if (rewards.jade) parts.push(`💎 仙玉 x${rewards.jade}`);
  if (rewards.exp) parts.push(`✨ 经验 x${rewards.exp}`);
  Object.keys(MATERIALS).forEach(key => {
    if (rewards[key]) parts.push(`${MATERIALS[key].icon} ${MATERIALS[key].name} x${rewards[key]}`);
  });
  if (rewards.pet) {
    const pet = PETS.find(p => p.id === rewards.pet);
    parts.push(`${pet ? pet.icon : '🐾'} ${pet ? pet.name : '宠物'}`);
  }
  if (rewards.mount) {
    const mount = MOUNTS.find(m => m.id === rewards.mount);
    parts.push(`${mount ? mount.icon : '🐎'} ${mount ? mount.name : '坐骑'}`);
  }
  return parts.length > 0 ? parts.join('　') : '无';
}

/* ================================================================
   AchievementScene
   ================================================================ */
export class AchievementScene {
  constructor(app) {
    this.app = app;
    this.container = new Container();
    this._listeners = [];
    this._exited = false;
    this._scroll = null;
    this._summaryText = null;
    this._hintText = null;
  }

  /* ===================== 生命周期 ===================== */

  async onEnter() {
    this._buildBackground();
    this._buildTopBar();
    this._buildSummary();
    this._buildBottomNav();
    this._rebuildList();

    // 先结算一次解锁，再提示本次新解锁的成就
    const unlocked = game.state.checkAchievements();
    if (unlocked.length > 0) {
      this._toast(`解锁新成就：${unlocked.map(a => a.name).join('、')}`);
      this._rebuildList();
    }
  }

  onExit() {
    this._exited = true;
    this._listeners.forEach(fn => { if (typeof fn === 'function') fn(); });
    this._listeners = [];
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
    const topBar = createTopBar('成就', true);
    topBar.onBack(() => game.scene.back());
    this.container.addChild(topBar.container);
  }

  _buildSummary() {
    const bar = new Container();
    bar.position.set(0, TOP_BAR_H);

    const bg = new Graphics();
    bg.beginFill(COLORS.BG_PANEL, 0.9);
    bg.lineStyle(1, COLORS.GOLD, 0.2);
    bg.drawRect(0, 0, SCREEN_W, SUMMARY_H);
    bg.endFill();
    bar.addChild(bg);

    this._summaryText = new Text('', {
      ...FONT.SUBTITLE,
      fontSize: 16,
      fill: '#ffc832',
      fontWeight: 'bold',
    });
    this._summaryText.anchor.set(0, 0.5);
    this._summaryText.position.set(20, SUMMARY_H / 2);
    bar.addChild(this._summaryText);

    this._hintText = new Text('', {
      ...FONT.SMALL,
      fontSize: 13,
      fill: '#888888',
    });
    this._hintText.anchor.set(1, 0.5);
    this._hintText.position.set(SCREEN_W - 20, SUMMARY_H / 2);
    bar.addChild(this._hintText);

    this.container.addChild(bar);
  }

  _buildBottomNav() {
    const nav = createBottomNav('achievement');
    nav.onTabChange(tab => {
      const map = { home: 'main', forge: 'forge', equip: 'equip', rank: 'social', daily: 'daily' };
      const target = map[tab];
      if (target && target !== 'achievement') game.scene.goto(target);
    });
    this.container.addChild(nav.container);
  }

  /* ===================== 列表 ===================== */

  _rebuildList() {
    if (this._exited) return;

    if (this._scroll) {
      this.container.removeChild(this._scroll);
      this._scroll.destroy({ children: true });
      this._scroll = null;
    }

    const list = game.state.getAchievements();
    const unlockedCount = list.filter(a => a.unlocked).length;
    const claimable = list.filter(a => a.unlocked && !a.claimed).length;

    if (this._summaryText) {
      this._summaryText.text = `成就　已解锁 ${unlockedCount}/${list.length}　可领取 ${claimable}`;
    }
    if (this._hintText) {
      this._hintText.text = claimable > 0 ? `有 ${claimable} 个奖励待领取` : '成就永久有效';
    }

    const { container: scrollView, content } = createScrollView(SCREEN_W, LIST_H);
    scrollView.position.set(0, CONTENT_Y);
    this._scroll = scrollView;

    const inner = new Container();
    inner.x = CARD_X;
    content.addChild(inner);

    if (list.length === 0) {
      const empty = new Text('暂无成就', {
        ...FONT.BODY,
        fontSize: 16,
        fill: '#666666',
      });
      empty.anchor.set(0.5);
      empty.position.set(CARD_W / 2, 80);
      inner.addChild(empty);
    }

    let cursorY = 12;
    list.forEach(ach => {
      const card = this._createAchievementCard(ach);
      card.position.set(0, cursorY);
      inner.addChild(card);
      cursorY += CARD_H + CARD_GAP;
    });

    this.container.addChild(scrollView);
  }

  _createAchievementCard(ach) {
    const card = new Container();
    const unlocked = !!ach.unlocked;
    const claimed = !!ach.claimed;
    const canClaim = unlocked && !claimed;

    card.addChild(createCard(0, 0, CARD_W, CARD_H));

    // 图标
    const iconBox = new Graphics();
    iconBox.beginFill(COLORS.BG_DARK, 0.7);
    iconBox.lineStyle(1, unlocked ? COLORS.GOLD : 0x444466, unlocked ? 0.5 : 0.4);
    iconBox.drawRoundedRect(14, 14, ICON_BOX, ICON_BOX, 10);
    iconBox.endFill();
    card.addChild(iconBox);

    const icon = new Text(ach.icon || '🏅', { fontSize: 34 });
    icon.anchor.set(0.5);
    icon.position.set(14 + ICON_BOX / 2, 14 + ICON_BOX / 2);
    card.addChild(icon);

    // 名称 + 描述
    const name = new Text(ach.name, {
      ...FONT.SUBTITLE,
      fontSize: 18,
      fill: !unlocked ? '#888888' : claimed ? '#aaaaaa' : '#ffc832',
      fontWeight: 'bold',
    });
    name.position.set(TEXT_X, 12);
    card.addChild(name);

    const desc = new Text(ach.desc || '', {
      ...FONT.SMALL,
      fontSize: 13,
      fill: unlocked ? '#aaaaaa' : '#777777',
    });
    desc.position.set(TEXT_X, 40);
    card.addChild(desc);

    // 进度条（组件自带 x/y 文本）
    const need = ach.condition?.value || 1;
    const bar = createProgressBar(BAR_W, 18, ach.progress || 0, need, unlocked ? COLORS.GREEN : COLORS.GOLD);
    bar.container.position.set(TEXT_X, 66);
    card.addChild(bar.container);

    // 奖励
    const rewardText = new Text(`奖励：${formatRewards(ach.rewards)}`, {
      ...FONT.SMALL,
      fontSize: 13,
      fill: unlocked ? '#44ff88' : '#668866',
      wordWrap: true,
      breakWords: true,
      wordWrapWidth: CARD_W - TEXT_X - BTN_W - 30,
    });
    rewardText.position.set(TEXT_X, 94);
    card.addChild(rewardText);

    // 右侧状态 / 领取按钮
    if (canClaim) {
      const btn = createButton('领取', BTN_W, BTN_H, {
        bg: 0x332200,
        border: COLORS.GOLD,
        textColor: '#ffc832',
        fontSize: 18,
      });
      btn.container.position.set(CARD_W - BTN_W - 14, (CARD_H - BTN_H) / 2);
      btn.onClick(() => this._claim(ach));
      card.addChild(btn.container);
    } else {
      const label = claimed ? '✅ 已领取' : '🔒 未解锁';
      const status = new Text(label, {
        ...FONT.SMALL,
        fontSize: 14,
        fill: claimed ? '#888888' : '#666666',
      });
      status.anchor.set(1, 0.5);
      status.position.set(CARD_W - 14, CARD_H / 2);
      card.addChild(status);
    }

    // 未解锁整体置灰
    if (!unlocked) card.alpha = 0.55;

    return card;
  }

  /* ===================== 领取 ===================== */

  _claim(ach) {
    const res = game.state.claimAchievement(ach.id);
    if (!res.ok) {
      this._toast(res.reason || '领取失败');
      return;
    }
    game.audio?.play('sfx_reward_claim');
    this._toast(`领取成功：${formatRewards(res.rewards)}`);
    this._rebuildList();
  }

  /* ===================== Toast ===================== */

  _toast(msg) {
    this.container.addChild(createToast(msg, 2000));
  }
}
