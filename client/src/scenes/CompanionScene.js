/**
 * 伙伴场景 - 玄铁战纪
 * 宠物 / 翅膀 / 坐骑 三个分区 + 元素切换区
 * 画布 750x1334 竖屏
 */
import { Container, Graphics, Text } from 'pixi.js';
import { game } from '../main.js';
import { COLORS, FONT, QUALITY, SCREEN_W, SCREEN_H } from '../config/constants.js';
import { ELEMENTS, PETS, MOUNTS, WING_TIERS, WING_NAMES } from '../config/data.js';
import { PET_IMAGES, WING_IMAGES, MOUNT_IMAGES } from '../config/assets.js';
import {
  createTopBar,
  createBottomNav,
  createPanel,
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
const TAB_BAR_H = 56;
const CONTENT_Y = TOP_BAR_H + TAB_BAR_H;
const CONTENT_H = SCREEN_H - CONTENT_Y - BOTTOM_NAV_H;

const CARD_X = 20;
const CARD_W = SCREEN_W - CARD_X * 2;
const CARD_H = 124;
const CARD_GAP = 12;
const ICON_BOX = 72;
const TEXT_X = 14 + ICON_BOX + 14;
const BTN_W = 104;
const BTN_H = 44;

const ELEMENT_IDS = Object.keys(ELEMENTS);
const ELEMENT_COLS = 4;
const ELEMENT_GAP = 12;
const ELEMENT_CELL_W = Math.floor((CARD_W - ELEMENT_GAP * (ELEMENT_COLS - 1)) / ELEMENT_COLS);
const ELEMENT_CELL_H = 140;

const TABS = [
  { id: 'pet', label: '宠物' },
  { id: 'wing', label: '翅膀' },
  { id: 'mount', label: '坐骑' },
  { id: 'element', label: '元素' },
];

/**
 * 品质兜底：data.js 里宠物/坐骑存在 quality:'gold'，但 constants.QUALITY 未定义该档
 * （constants 注明"不新增金档"），这里仅做展示兜底，不改动数据口径
 */
const QUALITY_FALLBACK = { gold: { label: '金品', color: 0xffd700, glow: 0xaa8800 } };

function getQuality(key) {
  return QUALITY[key] || QUALITY_FALLBACK[key] || QUALITY.white;
}

function toHex(color) {
  return '#' + color.toString(16).padStart(6, '0');
}

/** 获取方式文案（source 字段映射） */
function sourceText(source) {
  if (!source) return '暂未开放';
  const [type, arg] = String(source).split(':');
  switch (type) {
    case 'achievement': return '成就奖励';
    case 'daily': return '每日任务';
    case 'dungeon': return '副本掉落';
    case 'boss': return '世界BOSS掉落';
    case 'shop': return '商城购买';
    case 'rebirth': return `第 ${arg} 次转生赠送`;
    default: return '暂未开放';
  }
}

/** 翅膀阶位属性文案 */
function formatWingAttrs(tierData) {
  if (!tierData) return '无属性加成';
  const pct = v => `${Math.round(v * 100)}%`;
  const parts = [
    `减伤 ${pct(tierData.dmgReduce)}`,
    `伤害 +${pct(tierData.dmgPct)}`,
    `产出效率 +${pct(tierData.chopEff)}`,
  ];
  if (tierData.critPct) parts.push(`会心率 +${pct(tierData.critPct)}`);
  parts.push(`生命 +${tierData.hp}`);
  return parts.join('　');
}

/**
 * 把占位图挂到容器里（异步）：emojiText 存在时叠在 emoji 位置并隐藏 emoji
 * 映射缺失 / 加载失败 / 容器已销毁时保留原 emoji，不报错、不留空白
 */
function mountIconSprite(parent, emojiText, url, size, x, y, alive) {
  if (!url || !parent) return;
  game.assets.createSprite(url, { width: size, height: size })
    .then((sprite) => {
      if (parent.destroyed || (alive && !alive())) {
        sprite.destroy();
        return;
      }
      sprite.position.set(x, y);
      sprite.eventMode = 'none';
      if (emojiText && !emojiText.destroyed && emojiText.parent === parent) {
        parent.addChildAt(sprite, parent.getChildIndex(emojiText));
        emojiText.visible = false;
      } else {
        parent.addChild(sprite);
      }
    })
    .catch(() => {});
}

/* ================================================================
   CompanionScene
   ================================================================ */
export class CompanionScene {
  constructor(app) {
    this.app = app;
    this.container = new Container();
    this._listeners = [];
    this._exited = false;
    this._activeTab = 'pet';
    this._tabButtons = [];
    this._scroll = null;
  }

  /* ===================== 生命周期 ===================== */

  async onEnter() {
    this._buildBackground();
    this._buildTopBar();
    this._buildTabBar();
    this._buildBottomNav();
    this._rebuildContent();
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
    const topBar = createTopBar('伙伴', true);
    topBar.onBack(() => game.scene.back());
    this.container.addChild(topBar.container);
  }

  _buildBottomNav() {
    const nav = createBottomNav('companion');
    nav.onTabChange(tab => {
      const map = { home: 'main', forge: 'forge', equip: 'equip', rank: 'social', daily: 'daily' };
      const target = map[tab];
      if (target && target !== 'companion') game.scene.goto(target);
    });
    this.container.addChild(nav.container);
  }

  /* ===================== 分区 Tab ===================== */

  _buildTabBar() {
    const tabBar = new Container();
    tabBar.position.set(0, TOP_BAR_H);

    const bg = new Graphics();
    bg.beginFill(COLORS.BG_PANEL, 0.9);
    bg.lineStyle(1, COLORS.GOLD, 0.2);
    bg.drawRect(0, 0, SCREEN_W, TAB_BAR_H);
    bg.endFill();
    tabBar.addChild(bg);

    const tabW = SCREEN_W / TABS.length;

    TABS.forEach((tab, i) => {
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
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: 16,
        fill: '#888888',
      });
      label.anchor.set(0.5);
      label.position.set(tabW / 2, TAB_BAR_H / 2 - 4);
      tc.addChild(label);

      const indicator = new Graphics();
      indicator.beginFill(COLORS.GOLD, 1);
      indicator.drawRoundedRect(tabW / 2 - 20, TAB_BAR_H - 4, 40, 3, 1);
      indicator.endFill();
      tc.addChild(indicator);

      tc.on('pointerdown', () => tc.scale.set(0.95));
      tc.on('pointerup', () => {
        tc.scale.set(1.0);
        this._setTab(tab.id);
      });
      tc.on('pointerupoutside', () => tc.scale.set(1.0));

      tabBar.addChild(tc);
      this._tabButtons.push({ label, indicator, tabId: tab.id });
    });

    this.container.addChild(tabBar);
    this._updateTabHighlight();
  }

  _setTab(tabId) {
    if (this._activeTab === tabId) return;
    this._activeTab = tabId;
    this._updateTabHighlight();
    this._rebuildContent();
  }

  _updateTabHighlight() {
    this._tabButtons.forEach(tb => {
      const isActive = tb.tabId === this._activeTab;
      tb.label.style.fill = isActive ? '#ffc832' : '#888888';
      tb.label.style.fontWeight = isActive ? 'bold' : 'normal';
      tb.label.style.fontSize = isActive ? 18 : 16;
      tb.indicator.visible = isActive;
    });
  }

  /* ===================== 内容路由 ===================== */

  _rebuildContent() {
    if (this._exited) return;

    if (this._scroll) {
      this.container.removeChild(this._scroll);
      this._scroll.destroy({ children: true });
      this._scroll = null;
    }

    const { container: scrollView, content } = createScrollView(SCREEN_W, CONTENT_H);
    scrollView.position.set(0, CONTENT_Y);
    this._scroll = scrollView;

    const inner = new Container();
    inner.x = CARD_X;
    content.addChild(inner);

    switch (this._activeTab) {
      case 'pet':
        this._buildCompanionList(inner, PETS, true);
        break;
      case 'mount':
        this._buildCompanionList(inner, MOUNTS, false);
        break;
      case 'wing':
        this._buildWingContent(inner);
        break;
      case 'element':
        this._buildElementContent(inner);
        break;
    }

    this.container.addChild(scrollView);
  }

  /* ===================== 宠物 / 坐骑 ===================== */

  _buildCompanionList(inner, list, isPet) {
    const activeId = game.state.get(isPet ? 'petId' : 'mountId');

    let cursorY = 12;
    list.forEach(item => {
      const owned = isPet ? game.state.hasPet(item.id) : game.state.hasMount(item.id);
      const active = owned && activeId === item.id;
      const card = this._createCompanionCard(item, owned, active, isPet);
      card.position.set(0, cursorY);
      inner.addChild(card);
      cursorY += CARD_H + CARD_GAP;
    });
  }

  _createCompanionCard(item, owned, active, isPet) {
    const card = new Container();
    const q = getQuality(item.quality);
    const qColor = toHex(q.color);

    card.addChild(createCard(0, 0, CARD_W, CARD_H));

    // 出战中高亮边框
    if (active) {
      const hl = new Graphics();
      hl.lineStyle(2, COLORS.GOLD, 0.9);
      hl.drawRoundedRect(0, 0, CARD_W, CARD_H, 12);
      card.addChild(hl);
    }

    // 图标（品质色边框）
    const iconBox = new Graphics();
    iconBox.beginFill(COLORS.BG_DARK, 0.7);
    iconBox.lineStyle(2, q.color, 0.8);
    iconBox.drawRoundedRect(14, (CARD_H - ICON_BOX) / 2, ICON_BOX, ICON_BOX, 10);
    iconBox.endFill();
    card.addChild(iconBox);

    const icon = new Text(item.icon || '❓', { fontSize: 38 });
    icon.anchor.set(0.5);
    icon.position.set(14 + ICON_BOX / 2, (CARD_H - ICON_BOX) / 2 + ICON_BOX / 2);
    card.addChild(icon);
    mountIconSprite(
      card, icon, (isPet ? PET_IMAGES : MOUNT_IMAGES)[item.id], 60,
      14 + ICON_BOX / 2 - 30, (CARD_H - ICON_BOX) / 2 + ICON_BOX / 2 - 30,
      () => !this._exited
    );

    // 名称 + 品质
    const name = new Text(item.name, {
      ...FONT.SUBTITLE,
      fontSize: 18,
      fill: qColor,
      fontWeight: 'bold',
    });
    name.position.set(TEXT_X, 14);
    card.addChild(name);

    const qualityTag = new Text(`【${q.label}】`, {
      ...FONT.SMALL,
      fontSize: 13,
      fill: qColor,
    });
    qualityTag.position.set(TEXT_X + name.width + 4, 18);
    card.addChild(qualityTag);

    // 效果描述
    const desc = new Text(item.desc || '', {
      ...FONT.BODY,
      fontSize: 14,
      fill: '#cccccc',
      wordWrap: true,
      breakWords: true,
      wordWrapWidth: CARD_W - TEXT_X - BTN_W - 30,
    });
    desc.position.set(TEXT_X, 46);
    card.addChild(desc);

    // 状态 / 获取方式
    let statusText;
    let statusColor;
    if (active) {
      statusText = '出战中';
      statusColor = '#ffc832';
    } else if (owned) {
      statusText = '已拥有';
      statusColor = '#44ff88';
    } else {
      statusText = `获取方式：${sourceText(item.source)}`;
      statusColor = item.source ? '#ff8844' : '#888888';
    }
    const status = new Text(statusText, {
      ...FONT.SMALL,
      fontSize: 13,
      fill: statusColor,
    });
    status.position.set(TEXT_X, 88);
    card.addChild(status);

    // 右侧操作
    if (owned) {
      const btn = createButton(active ? '休息' : '出战', BTN_W, BTN_H, active
        ? { bg: 0x222233, border: 0x666688, textColor: '#cccccc', fontSize: 17 }
        : { bg: 0x332200, border: COLORS.GOLD, textColor: '#ffc832', fontSize: 17 });
      btn.container.position.set(CARD_W - BTN_W - 14, (CARD_H - BTN_H) / 2);
      btn.onClick(() => this._toggleEquip(item, isPet, active));
      card.addChild(btn.container);
    } else {
      const lock = new Text('🔒 未拥有', {
        ...FONT.SMALL,
        fontSize: 14,
        fill: '#666666',
      });
      lock.anchor.set(1, 0.5);
      lock.position.set(CARD_W - 14, CARD_H / 2);
      card.addChild(lock);
    }

    return card;
  }

  _toggleEquip(item, isPet, active) {
    const ok = active
      ? (isPet ? game.state.equipPet(null) : game.state.equipMount(null))
      : (isPet ? game.state.equipPet(item.id) : game.state.equipMount(item.id));

    if (!ok) {
      this._toast('操作失败');
      return;
    }
    game.audio?.play('sfx_equip');
    this._toast(active ? `${item.name} 已休息` : `${item.name} 已出战`);
    this._rebuildContent();
  }

  /* ===================== 翅膀 ===================== */

  _buildWingContent(inner) {
    const info = game.state.getWingInfo();
    const classId = game.state.get('classId');
    const names = WING_NAMES[classId] || WING_NAMES.sword;
    const up = info.upgrade;
    const nextTier = up ? WING_TIERS.find(t => t.tier === up.to) : null;

    // ── 当前阶位 ──
    const curPanel = createPanel(0, 10, CARD_W, 170, '当前翅膀');
    inner.addChild(curPanel.container);
    if (info.tier > 0) {
      mountIconSprite(
        curPanel.content, null, WING_IMAGES[`tier_${info.tier}`], 64,
        CARD_W - 20 - 64, 4,
        () => !this._exited
      );
    }

    const curTitle = new Text(
      info.tier > 0 ? `${info.tier} 阶 · ${info.name}` : '尚未拥有翅膀',
      {
        ...FONT.SUBTITLE,
        fontSize: 20,
        fill: info.tier > 0 ? '#ffc832' : '#888888',
        fontWeight: 'bold',
      }
    );
    curTitle.position.set(20, 6);
    curPanel.content.addChild(curTitle);

    if (info.cur) {
      const q = getQuality(info.cur.quality);
      const qTag = new Text(`【${q.label}】`, {
        ...FONT.SMALL,
        fontSize: 14,
        fill: toHex(q.color),
      });
      qTag.position.set(20 + curTitle.width + 6, 12);
      curPanel.content.addChild(qTag);
    }

    const curAttrs = new Text(formatWingAttrs(info.cur), {
      ...FONT.BODY,
      fontSize: 14,
      fill: '#cccccc',
      wordWrap: true,
      breakWords: true,
      wordWrapWidth: CARD_W - 40,
      lineHeight: 24,
    });
    curAttrs.position.set(20, 44);
    curPanel.content.addChild(curAttrs);

    // ── 下一阶位 ──
    const nextPanel = createPanel(0, 190, CARD_W, 270, up ? `进阶 → ${up.to} 阶` : '进阶');
    inner.addChild(nextPanel.container);

    if (!up) {
      const maxText = new Text('已达最高阶', {
        ...FONT.SUBTITLE,
        fontSize: 18,
        fill: '#ff8844',
        fontWeight: 'bold',
      });
      maxText.position.set(20, 6);
      nextPanel.content.addChild(maxText);
      return;
    }

    const nextName = names[up.to - 1] || '';
    const nextTitle = new Text(`下一阶：${up.to} 阶 · ${nextName}`, {
      ...FONT.SUBTITLE,
      fontSize: 18,
      fill: '#ffffff',
      fontWeight: 'bold',
    });
    nextTitle.position.set(20, 6);
    nextPanel.content.addChild(nextTitle);
    mountIconSprite(
      nextPanel.content, null, WING_IMAGES[`tier_${up.to}`], 64,
      CARD_W - 20 - 64, 4,
      () => !this._exited
    );

    const nextAttrs = new Text(formatWingAttrs(nextTier), {
      ...FONT.BODY,
      fontSize: 14,
      fill: '#44ff88',
      wordWrap: true,
      breakWords: true,
      wordWrapWidth: CARD_W - 40,
      lineHeight: 24,
    });
    nextAttrs.position.set(20, 38);
    nextPanel.content.addChild(nextAttrs);

    // 消耗（材料是否足够用颜色区分）
    const featherOk = info.feathers >= up.feathers;
    const goldOk = info.gold >= up.gold;
    const costLines = [
      {
        text: `消耗：🪶 灵韵之羽 ${info.feathers}/${up.feathers}${featherOk ? '' : '（不足）'}`,
        fill: featherOk ? '#44ff88' : '#ff6666',
      },
      {
        text: `　　　💰 金币 ${info.gold.toLocaleString()}/${up.gold.toLocaleString()}${goldOk ? '' : '（不足）'}`,
        fill: goldOk ? '#44ff88' : '#ff6666',
      },
      {
        text: `成功率：${Math.round((up.rate ?? 1) * 100)}%${up.blessingPerFail > 0 ? '（祝福值满必成）' : ''}`,
        fill: '#ffc832',
      },
      {
        text: up.blessingPerFail > 0
          ? `祝福值 ${info.blessing}/${info.blessingMax}　每次失败 +${up.blessingPerFail}，满值下次必成`
          : `祝福值 ${info.blessing}/${info.blessingMax}　该阶段失败不累积祝福值`,
        fill: '#44ffff',
      },
    ];
    let lineY = 88;
    costLines.forEach(line => {
      const t = new Text(line.text, {
        ...FONT.BODY,
        fontSize: 14,
        fill: line.fill,
      });
      t.position.set(20, lineY);
      nextPanel.content.addChild(t);
      lineY += 28;
    });

    // ── 进阶按钮 ──
    const enough = featherOk && goldOk;
    const btnW = 320;
    const btn = createButton(info.tier === 0 ? '获取翅膀' : '进阶', btnW, 60, {
      bg: 0x332200,
      border: COLORS.GOLD,
      textColor: '#ffc832',
      fontSize: 22,
    });
    btn.container.position.set((CARD_W - btnW) / 2, 478);
    if (!enough) btn.container.alpha = 0.5;
    btn.onClick(() => this._upgradeWing());
    inner.addChild(btn.container);

    const hint = new Text('进阶失败不降阶，但消耗的材料不返还', {
      ...FONT.SMALL,
      fontSize: 13,
      fill: '#888888',
    });
    hint.anchor.set(0.5, 0);
    hint.position.set(CARD_W / 2, 552);
    inner.addChild(hint);
  }

  _upgradeWing() {
    const res = game.state.upgradeWing();
    if (!res.ok) {
      this._toast(res.reason || '进阶失败');
      return;
    }
    if (res.success) {
      game.audio?.play('sfx_refine_success');
      const info = game.state.getWingInfo();
      this._toast(`进阶成功！当前 ${res.tier} 阶 · ${info.name}`);
    } else {
      game.audio?.play('sfx_refine_fail');
      this._toast('进阶失败：不降阶，材料不返还，祝福值提升');
    }
    this._rebuildContent();
  }

  /* ===================== 元素 ===================== */

  _buildElementContent(inner) {
    const curId = game.state.get('element');
    const cur = ELEMENTS[curId] || ELEMENTS.fire;
    const stones = game.state.get('elementStones') || 0;
    const strong = ELEMENTS[cur.strong];
    const weak = ELEMENTS[cur.weak];

    const panel = createPanel(0, 10, CARD_W, 150, '元素切换');
    inner.addChild(panel.container);

    const curLine = new Text(`当前元素：${cur.icon} ${cur.name}`, {
      ...FONT.SUBTITLE,
      fontSize: 18,
      fill: '#ffc832',
      fontWeight: 'bold',
    });
    curLine.position.set(20, 4);
    panel.content.addChild(curLine);

    const relLine = new Text(
      `克制 ${strong ? strong.icon + strong.name : '—'}　　被 ${weak ? weak.icon + weak.name : '—'} 克制`,
      {
        ...FONT.BODY,
        fontSize: 14,
        fill: '#cccccc',
      }
    );
    relLine.position.set(20, 36);
    panel.content.addChild(relLine);

    const stoneLine = new Text(
      `元素石：${stones}　（切换消耗 1 颗）${stones < 1 ? '　元素石不足' : ''}`,
      {
        ...FONT.BODY,
        fontSize: 14,
        fill: stones < 1 ? '#ff6666' : '#44ff88',
      }
    );
    stoneLine.position.set(20, 66);
    panel.content.addChild(stoneLine);

    // 8 元素按钮（4 x 2）
    ELEMENT_IDS.forEach((id, i) => {
      const cell = this._createElementCell(id, id === curId);
      const col = i % ELEMENT_COLS;
      const row = Math.floor(i / ELEMENT_COLS);
      cell.position.set(
        col * (ELEMENT_CELL_W + ELEMENT_GAP),
        172 + row * (ELEMENT_CELL_H + ELEMENT_GAP)
      );
      inner.addChild(cell);
    });
  }

  _createElementCell(id, isCurrent) {
    const el = ELEMENTS[id];
    const cell = new Container();
    cell.eventMode = 'static';
    cell.cursor = isCurrent ? 'default' : 'pointer';

    const bg = new Graphics();
    bg.beginFill(COLORS.BG_CARD, isCurrent ? 0.95 : 0.8);
    bg.lineStyle(isCurrent ? 2 : 1, isCurrent ? COLORS.GOLD : 0x2a2a4a, isCurrent ? 0.9 : 0.5);
    bg.drawRoundedRect(0, 0, ELEMENT_CELL_W, ELEMENT_CELL_H, 12);
    bg.endFill();
    cell.addChild(bg);

    const icon = new Text(el.icon, { fontSize: 34 });
    icon.anchor.set(0.5);
    icon.position.set(ELEMENT_CELL_W / 2, 30);
    cell.addChild(icon);

    const name = new Text(el.name, {
      ...FONT.SUBTITLE,
      fontSize: 16,
      fill: isCurrent ? '#ffc832' : '#ffffff',
      fontWeight: 'bold',
    });
    name.anchor.set(0.5, 0);
    name.position.set(ELEMENT_CELL_W / 2, 56);
    cell.addChild(name);

    const strong = ELEMENTS[el.strong];
    const weak = ELEMENTS[el.weak];
    const rel1 = new Text(`克制 ${strong ? strong.icon + strong.name : '—'}`, {
      ...FONT.SMALL,
      fontSize: 12,
      fill: '#44ff88',
    });
    rel1.anchor.set(0.5, 0);
    rel1.position.set(ELEMENT_CELL_W / 2, 84);
    cell.addChild(rel1);

    const rel2 = new Text(`被克 ${weak ? weak.icon + weak.name : '—'}`, {
      ...FONT.SMALL,
      fontSize: 12,
      fill: '#ff6666',
    });
    rel2.anchor.set(0.5, 0);
    rel2.position.set(ELEMENT_CELL_W / 2, 104);
    cell.addChild(rel2);

    if (isCurrent) {
      const badge = new Text('当前', {
        ...FONT.SMALL,
        fontSize: 11,
        fill: '#ffc832',
        fontWeight: 'bold',
      });
      badge.anchor.set(1, 0);
      badge.position.set(ELEMENT_CELL_W - 8, 6);
      cell.addChild(badge);
    }

    cell.on('pointerdown', () => cell.scale.set(0.96));
    cell.on('pointerup', () => {
      cell.scale.set(1.0);
      this._switchElement(id);
    });
    cell.on('pointerupoutside', () => cell.scale.set(1.0));

    return cell;
  }

  _switchElement(id) {
    if (id === game.state.get('element')) {
      this._toast('当前已是该元素');
      return;
    }
    const stones = game.state.get('elementStones') || 0;
    if (stones < 1) {
      this._toast('元素石不足，无法切换');
      return;
    }
    const ok = game.state.switchElement(id);
    if (!ok) {
      this._toast('切换失败');
      return;
    }
    const el = ELEMENTS[id];
    game.audio?.play('sfx_choice_select');
    this._toast(`已切换为 ${el.icon} ${el.name} 元素`);
    this._rebuildContent();
  }

  /* ===================== Toast ===================== */

  _toast(msg) {
    this.container.addChild(createToast(msg, 2000));
  }
}
