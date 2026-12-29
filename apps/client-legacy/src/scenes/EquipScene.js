/**
 * 装备管理场景 - 玄铁战纪
 * 查看、装备、卸下、比较、分解、回收装备
 * 画布 750x1334 竖屏
 */
import { Container, Graphics, Text } from 'pixi.js';
import { game } from '../main.js';
import { COLORS, FONT, SCREEN_W, SCREEN_H, QUALITY, SLOT_LABELS, INVENTORY } from '../config/constants.js';
import { EQUIP_SETS, BUILD_TAGS, DECOMPOSE_TABLE, MATERIALS, formatAffix } from '../config/data.js';
import { EQUIP_IMAGE_BY_NAME } from '../config/assets.js';
import {
  createTopBar,
  createBottomNav,
  createPanel,
  createButton,
  createItemIcon,
  createProgressBar,
  createScrollView,
  createToast,
} from '../display/UIComponents.js';

/* ================================================================
   布局常量
   ================================================================ */
const TOP_BAR_H = 80;
const BOTTOM_NAV_H = 90;
const PANEL_PAD = 20;
const PANEL_W = SCREEN_W - PANEL_PAD * 2;
const DOLL_H = 300;
const DETAIL_H = 460;
const FILTER_H = 60;

/** 装备槽位布局（相对角色中心，用于纸娃娃） */
const SLOT_LAYOUT = [
  { key: 'weapon',   dx: -130, dy: -45 },
  { key: 'armor',    dx: -55,  dy: -75 },
  { key: 'helmet',   dx: 0,    dy: -95 },
  { key: 'gloves',   dx: 55,   dy: -75 },
  { key: 'boots',    dx: -55,  dy: 55 },
  { key: 'leggings', dx: 55,   dy: 55 },
  { key: 'ring',     dx: 130,  dy: -45 },
  { key: 'necklace', dx: 0,    dy: 90 },
];

const SLOT_ICONS = {
  weapon: '⚔️', armor: '🛡️', helmet: '⛑️',
  gloves: '🧤', boots: '👢', leggings: '🦿',
  ring: '💍', necklace: '📿',
};

const FILTER_TABS = [
  { id: 'all',     label: '全部' },
  { id: 'weapon',  label: '武器' },
  { id: 'armor',   label: '防具' },
  { id: 'accessory', label: '饰品' },
];

const SORT_OPTIONS = [
  { id: 'power',   label: '战力↓' },
  { id: 'quality', label: '品质↓' },
  { id: 'recent',  label: '最新' },
];

const ACCESSORY_SLOTS = ['ring', 'necklace'];
const DEFENSE_SLOTS = ['armor', 'helmet', 'gloves', 'boots', 'leggings'];

/**
 * 把装备占位图挂进 createItemIcon 生成的图标容器（异步）
 * 映射缺失 / 加载失败 / 容器已销毁时保留原 emoji，不报错、不留空白
 */
function mountEquipImage(iconContainer, url, size, alive) {
  if (!url || !iconContainer) return;
  game.assets.createSprite(url, { width: size, height: size })
    .then((sprite) => {
      if (iconContainer.destroyed || (alive && !alive())) {
        sprite.destroy();
        return;
      }
      const emoji = iconContainer.children.find(c => c instanceof Text) || null;
      sprite.position.set(2, 2);
      sprite.eventMode = 'none';
      if (emoji) {
        iconContainer.addChildAt(sprite, iconContainer.getChildIndex(emoji));
        emoji.visible = false;
      } else {
        iconContainer.addChild(sprite);
      }
    })
    .catch(() => {});
}

/* ================================================================
   EquipScene
   ================================================================ */
export class EquipScene {
  constructor(app) {
    this.app = app;
    this.container = new Container();

    // 子容器引用
    this._dollContainer = null;
    this._listContent = null;
    this._detailPanel = null;
    this._setSummaryPanel = null;

    // 状态
    this._selectedItem = null;
    this._activeFilter = 'all';
    this._activeSort = 'power';
    this._detailVisible = false;
    this._timeouts = [];
  }

  /* ===================== 生命周期 ===================== */

  async onEnter() {
    this._buildBackground();
    this._buildTopBar();
    this._buildPaperDoll();
    this._buildEquipmentList();
    this._buildDetailPanel();
    this._buildSetSummary();
    this._buildBottomNav();
  }

  onExit() {
    this._detailAnimCancelled = true;
    this._timeouts.forEach(clearTimeout);
    this._timeouts = [];
    while (this.container.children.length > 0) {
      const child = this.container.children[this.container.children.length - 1];
      this.container.removeChild(child);
      child.destroy({ children: true });
    }
  }

  /* ===================== 背景 ===================== */

  _buildBackground() {
    const bg = new Graphics();
    bg.beginFill(COLORS.BG_DARK);
    bg.drawRect(0, 0, SCREEN_W, SCREEN_H);
    bg.endFill();
    this.container.addChild(bg);
  }

  /* ===================== 顶栏 ===================== */

  _buildTopBar() {
    const topBar = createTopBar('装备管理', true);
    topBar.onBack(() => game.scene.goto('main'));
    this.container.addChild(topBar.container);

    // 总战力显示
    const s = game.state.snapshot();
    const powerText = new Text(
      `战力 ${s.power.toLocaleString()}`,
      { ...FONT.GOLD, fontSize: 18 }
    );
    powerText.anchor.set(0.5, 0.5);
    powerText.position.set(SCREEN_W - 100, TOP_BAR_H / 2);
    this.container.addChild(powerText);
    this._powerText = powerText;

    // 背包容量
    const capacityText = new Text('', {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 14,
      fill: '#aaaaaa',
    });
    capacityText.anchor.set(1, 0.5);
    capacityText.position.set(SCREEN_W - 190, TOP_BAR_H / 2);
    this.container.addChild(capacityText);
    this._capacityText = capacityText;
    this._refreshCapacity();
  }

  /** 刷新背包容量显示（满包时标红） */
  _refreshCapacity() {
    if (!this._capacityText) return;
    const count = (game.state.get('inventory') || []).length;
    const full = count >= INVENTORY.MAX;
    this._capacityText.text = `背包 ${count}/${INVENTORY.MAX}`;
    this._capacityText.style.fill = full ? '#ff6666' : '#aaaaaa';
  }

  /* ===================== 纸娃娃 ===================== */

  _buildPaperDoll() {
    const dollY = TOP_BAR_H + 8;
    const { container: panel, content } = createPanel(
      PANEL_PAD, dollY, PANEL_W, DOLL_H, '角色装备'
    );
    this._dollContainer = content;
    this._dollPanel = panel;

    const centerX = PANEL_W / 2;
    const centerY = (DOLL_H - 48) / 2;

    // 角色剪影背景
    const silhouette = new Graphics();
    silhouette.beginFill(0x0a0a20, 0.4);
    silhouette.drawCircle(centerX, centerY - 10, 50);
    silhouette.endFill();
    silhouette.beginFill(0x0a0a20, 0.3);
    silhouette.drawRoundedRect(centerX - 30, centerY + 35, 60, 50, 8);
    silhouette.endFill();
    content.addChild(silhouette);

    // 绘制装备槽
    // equipment 只保存"已穿戴"装备
    const equippedItems = game.state.get('equipment') || [];

    SLOT_LAYOUT.forEach(({ key, dx, dy }) => {
      const item = equippedItems.find(e => e.slot === key);
      const slotX = centerX + dx - 26;
      const slotY = centerY + dy - 26;

      if (item) {
        const icon = createItemIcon(
          { icon: item.icon, quality: item.quality, refineLevel: item.refineLevel },
          52
        );
        icon.position.set(slotX, slotY);
        icon.eventMode = 'static';
        icon.cursor = 'pointer';
        icon.on('pointerup', () => this._showDetail(item));
        content.addChild(icon);
        mountEquipImage(icon, EQUIP_IMAGE_BY_NAME[item.name], 48, () => !this.container.destroyed);
      } else {
        // 空槽位
        const emptySlot = new Graphics();
        emptySlot.beginFill(0x111128, 0.6);
        emptySlot.lineStyle(1, 0x333355, 0.3);
        emptySlot.drawRoundedRect(slotX, slotY, 52, 52, 8);
        emptySlot.endFill();
        content.addChild(emptySlot);

        const slotIcon = new Text(
          SLOT_ICONS[key] || '?',
          { fontSize: 20 }
        );
        slotIcon.anchor.set(0.5);
        slotIcon.position.set(slotX + 26, slotY + 26);
        slotIcon.alpha = 0.25;
        content.addChild(slotIcon);
      }

      // 槽位名标签
      const slotLabel = new Text(
        SLOT_LABELS[key] || key,
        { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 11, fill: '#666666' }
      );
      slotLabel.anchor.set(0.5, 0);
      slotLabel.position.set(slotX + 26, slotY + 54);
      content.addChild(slotLabel);
    });

    this.container.addChild(panel);
  }

  /* ===================== 套装进度指示 ===================== */

  _refreshDollSetIndicators() {
    // 在纸娃娃区域底部显示套装进度
    const equipped = (game.state.get('equipment') || []).filter(e => e.equipped && e.setName);
    const counts = {};
    equipped.forEach(e => {
      counts[e.setName] = (counts[e.setName] || 0) + 1;
    });

    const centerX = PANEL_W / 2;
    const baseY = DOLL_H - 58;

    // 清除旧的套装指示器
    const existing = this._dollContainer.children.filter(c => c._isSetIndicator);
    existing.forEach(c => {
      this._dollContainer.removeChild(c);
      c.destroy({ children: true });
    });

    const setNames = Object.keys(counts);
    if (setNames.length === 0) return;

    const indicatorW = Math.min(160 * setNames.length, PANEL_W - 20);
    const startX = (PANEL_W - indicatorW) / 2;

    setNames.forEach((setName, i) => {
      const set = EQUIP_SETS[setName];
      if (!set) return;

      const totalPieces = Object.keys(set.bonus).length > 0
        ? Math.max(...Object.keys(set.bonus).map(Number))
        : 0;
      const owned = counts[setName];

      const indicator = new Text(
        `${set.icon} ${setName} ${owned}/${totalPieces}`,
        {
          fontFamily: 'Microsoft YaHei, sans-serif',
          fontSize: 13,
          fill: owned >= totalPieces ? '#ffc832' : '#aaaaaa',
          fontWeight: owned >= totalPieces ? 'bold' : 'normal',
        }
      );
      indicator.anchor.set(0.5, 0);
      indicator.position.set(startX + i * 160 + 80, baseY);
      indicator._isSetIndicator = true;
      this._dollContainer.addChild(indicator);
    });
  }

  /* ===================== 装备列表 ===================== */

  _buildEquipmentList() {
    const listY = TOP_BAR_H + 8 + DOLL_H + 8;
    const filterY = listY;
    const scrollY = filterY + FILTER_H;
    const SET_SUMMARY_H = 108; // 100 height + 8 gap
    const scrollH = SCREEN_H - scrollY - BOTTOM_NAV_H - SET_SUMMARY_H;

    // 筛选标签栏
    this._buildFilterTabs(filterY);

    // 滚动列表
    const { container: scrollView, content } = createScrollView(PANEL_W, scrollH);
    scrollView.position.set(PANEL_PAD, scrollY);
    this._listContent = content;
    this._scrollView = scrollView;
    this._scrollH = scrollH;
    this.container.addChild(scrollView);

    this._refreshList();
  }

  _buildFilterTabs(y) {
    this._filterContainer = new Container();
    this._filterContainer.position.set(PANEL_PAD, y);

    this._renderFilterTabs();
    this.container.addChild(this._filterContainer);
  }

  _renderFilterTabs() {
    this._filterContainer.removeChildren();

    const tabW = PANEL_W / FILTER_TABS.length;
    FILTER_TABS.forEach((tab, i) => {
      const isActive = this._activeFilter === tab.id;

      const tabBtn = new Container();
      tabBtn.eventMode = 'static';
      tabBtn.cursor = 'pointer';

      const bg = new Graphics();
      bg.beginFill(isActive ? COLORS.BG_PANEL : COLORS.BG_CARD, 0.9);
      bg.lineStyle(1, isActive ? COLORS.GOLD : 0x333355, 0.5);
      bg.drawRoundedRect(i * tabW, 0, tabW, 32, 6);
      bg.endFill();
      tabBtn.addChild(bg);

      const label = new Text(tab.label, {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: 14,
        fill: isActive ? '#ffc832' : '#888888',
        fontWeight: isActive ? 'bold' : 'normal',
      });
      label.anchor.set(0.5, 0.5);
      label.position.set(i * tabW + tabW / 2, 16);
      tabBtn.addChild(label);

      tabBtn.on('pointerup', () => {
        this._activeFilter = tab.id;
        this._renderFilterTabs();
        this._refreshList();
      });

      this._filterContainer.addChild(tabBtn);
    });

    // 排序按钮（第一行下方）
    const sortY = 36;
    const sortW = PANEL_W / SORT_OPTIONS.length;
    SORT_OPTIONS.forEach((opt, i) => {
      const isActive = this._activeSort === opt.id;

      const sortBtn = new Container();
      sortBtn.eventMode = 'static';
      sortBtn.cursor = 'pointer';

      const bg = new Graphics();
      bg.beginFill(isActive ? 0x222244 : 0x111128, 0.8);
      bg.lineStyle(1, isActive ? COLORS.GOLD : 0x222244, 0.3);
      bg.drawRoundedRect(i * sortW, sortY, sortW, 22, 4);
      bg.endFill();
      sortBtn.addChild(bg);

      const label = new Text(opt.label, {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: 12,
        fill: isActive ? '#ffc832' : '#666666',
      });
      label.anchor.set(0.5, 0.5);
      label.position.set(i * sortW + sortW / 2, sortY + 11);
      sortBtn.addChild(label);

      sortBtn.on('pointerup', () => {
        this._activeSort = opt.id;
        this._renderFilterTabs();
        this._refreshList();
      });

      this._filterContainer.addChild(sortBtn);
    });
  }

  /* ===================== 刷新列表 ===================== */

  _refreshList() {
    this._listContent.removeChildren();

    // 背包保存全部物品（含已穿戴），equipment 只是其子集
    const inventory = game.state.get('inventory') || [];
    const allItems = [...inventory];

    // 满包提示
    let offsetY = 0;
    if (inventory.length >= INVENTORY.MAX) {
      const fullHint = new Text(
        `背包已满（${inventory.length}/${INVENTORY.MAX}），新掉落将自动分解`,
        {
          fontFamily: 'Microsoft YaHei, sans-serif',
          fontSize: 13,
          fill: '#ff6666',
        }
      );
      fullHint.position.set(10, 4);
      this._listContent.addChild(fullHint);
      offsetY = 28;
    }

    // 筛选
    let filtered = allItems;
    if (this._activeFilter === 'weapon') {
      filtered = allItems.filter(i => i.slot === 'weapon');
    } else if (this._activeFilter === 'armor') {
      filtered = allItems.filter(i => DEFENSE_SLOTS.includes(i.slot));
    } else if (this._activeFilter === 'accessory') {
      filtered = allItems.filter(i => ACCESSORY_SLOTS.includes(i.slot));
    }

    // 排序
    const qualityOrder = { orange: 5, purple: 4, blue: 3, green: 2, white: 1 };
    if (this._activeSort === 'power') {
      filtered.sort((a, b) => (b.power || b.basePower || 0) - (a.power || a.basePower || 0));
    } else if (this._activeSort === 'quality') {
      filtered.sort((a, b) => (qualityOrder[b.quality] || 0) - (qualityOrder[a.quality] || 0));
    } else if (this._activeSort === 'recent') {
      filtered.reverse();
    }

    if (filtered.length === 0) {
      const empty = new Text('暂无装备', {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: 16,
        fill: '#666666',
      });
      empty.anchor.set(0.5, 0);
      empty.position.set(PANEL_W / 2, 40 + offsetY);
      this._listContent.addChild(empty);
      return;
    }

    const ROW_H = 72;
    filtered.forEach((item, idx) => {
      const row = this._createItemRow(item, idx, ROW_H);
      row.position.set(0, offsetY + idx * (ROW_H + 4));
      this._listContent.addChild(row);
    });
  }

  _createItemRow(item, idx, rowH) {
    const row = new Container();
    row.eventMode = 'static';
    row.cursor = 'pointer';

    const qData = QUALITY[item.quality] || QUALITY.white;
    const isEquipped = !!item.equipped;

    // 行背景
    const bg = new Graphics();
    bg.beginFill(COLORS.BG_CARD, 0.7);
    bg.lineStyle(1, isEquipped ? COLORS.GOLD : 0x2a2a4a, 0.4);
    bg.drawRoundedRect(0, 0, PANEL_W, rowH, 8);
    bg.endFill();
    row.addChild(bg);

    // 物品图标
    const icon = createItemIcon(
      { icon: item.icon, quality: item.quality, refineLevel: item.refineLevel },
      48
    );
    icon.position.set(10, (rowH - 48) / 2);
    row.addChild(icon);
    mountEquipImage(icon, EQUIP_IMAGE_BY_NAME[item.name], 44, () => !this.container.destroyed);

    // 物品名（品质色）
    const nameColor = `#${qData.color.toString(16).padStart(6, '0')}`;
    const nameText = new Text(
      item.name + (item.refineLevel > 0 ? ` +${item.refineLevel}` : ''),
      {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: 15,
        fill: nameColor,
        fontWeight: 'bold',
      }
    );
    nameText.position.set(68, 8);
    row.addChild(nameText);

    // 战力
    const power = item.power || item.basePower || 0;
    const powerText = new Text(
      `战力 ${power}`,
      { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 13, fill: '#ffc832' }
    );
    powerText.position.set(68, 30);
    row.addChild(powerText);

    // 槽位标签
    const slotText = new Text(
      SLOT_LABELS[item.slot] || item.slot,
      { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 12, fill: '#888888' }
    );
    slotText.position.set(68, 50);
    row.addChild(slotText);

    // 套装标签
    if (item.setName) {
      const setText = new Text(
        `[${item.setName}]`,
        { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 11, fill: '#aa88ff' }
      );
      setText.position.set(150, 50);
      row.addChild(setText);
    }

    // 已装备徽章
    if (isEquipped) {
      const badge = new Container();
      badge.position.set(PANEL_W - 72, (rowH - 22) / 2);

      const badgeBg = new Graphics();
      badgeBg.beginFill(COLORS.GOLD, 0.2);
      badgeBg.lineStyle(1, COLORS.GOLD, 0.6);
      badgeBg.drawRoundedRect(0, 0, 60, 22, 4);
      badgeBg.endFill();
      badge.addChild(badgeBg);

      const badgeText = new Text('已装备', {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: 11,
        fill: '#ffc832',
        fontWeight: 'bold',
      });
      badgeText.anchor.set(0.5, 0.5);
      badgeText.position.set(30, 11);
      badge.addChild(badgeText);

      row.addChild(badge);
    }

    // 交互
    row.on('pointerdown', () => { bg.tint = 0xaaaaaa; });
    row.on('pointerup', () => {
      bg.tint = 0xffffff;
      this._showDetail(item);
    });
    row.on('pointerupoutside', () => { bg.tint = 0xffffff; });

    return row;
  }

  /* ===================== 详情面板 ===================== */

  _buildDetailPanel() {
    // 详情面板初始隐藏
    this._detailPanel = new Container();
    this._detailPanel.visible = false;
    this._detailPanel.position.set(0, SCREEN_H);
    this.container.addChild(this._detailPanel);
  }

  _showDetail(item) {
    this._selectedItem = item;
    this._detailVisible = true;
    this._detailPanel.removeChildren();

    // 遮罩
    const mask = new Graphics();
    mask.beginFill(0x000000, 0.6);
    mask.drawRect(0, 0, SCREEN_W, SCREEN_H);
    mask.endFill();
    mask.eventMode = 'static';
    mask.on('pointerup', () => this._hideDetail());
    this._detailPanel.addChild(mask);

    // 面板
    const panelX = 20;
    const panelY = SCREEN_H - DETAIL_H - BOTTOM_NAV_H;
    const { container: panel, content } = createPanel(
      panelX, panelY, PANEL_W, DETAIL_H, '装备详情'
    );

    // 关闭按钮
    const closeBtn = new Text('✕', {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 22,
      fill: '#888888',
    });
    closeBtn.anchor.set(0.5);
    closeBtn.position.set(PANEL_W - 20, 20);
    closeBtn.eventMode = 'static';
    closeBtn.cursor = 'pointer';
    closeBtn.on('pointerup', () => this._hideDetail());
    panel.addChild(closeBtn);

    this._detailPanel.addChild(panel);
    this._buildDetailContent(content, item);

    // 滑入动画
    this._detailPanel.visible = true;
    this._detailPanel.y = SCREEN_H;
    this._detailAnimCancelled = false;
    const startY = SCREEN_H;
    const targetY = 0;
    const start = performance.now();
    const dur = 300;

    const animate = () => {
      if (this._detailAnimCancelled) return;
      const t = Math.min((performance.now() - start) / dur, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      this._detailPanel.y = startY + (targetY - startY) * ease;
      if (t < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }

  _hideDetail() {
    const startY = this._detailPanel.y;
    const targetY = SCREEN_H;
    const start = performance.now();
    const dur = 250;

    const animate = () => {
      if (this._detailAnimCancelled) return;
      const t = Math.min((performance.now() - start) / dur, 1);
      this._detailPanel.y = startY + (targetY - startY) * t;
      if (t < 1) {
        requestAnimationFrame(animate);
      } else {
        this._detailPanel.visible = false;
        this._detailPanel.removeChildren();
        this._selectedItem = null;
        this._detailVisible = false;
      }
    };
    requestAnimationFrame(animate);
  }

  _buildDetailContent(content, item) {
    const qData = QUALITY[item.quality] || QUALITY.white;
    const nameColor = `#${qData.color.toString(16).padStart(6, '0')}`;
    let cy = 8;
    const innerW = PANEL_W - 40;

    // 物品名 + 品质
    const headerLine = new Text(
      `${item.icon} ${item.name}  [${qData.label}]`,
      { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 18, fill: nameColor, fontWeight: 'bold' }
    );
    headerLine.position.set(20, cy);
    content.addChild(headerLine);

    // 装备占位图（独立图标放在标题行右侧，标题文案保持原样）
    const detailIconUrl = EQUIP_IMAGE_BY_NAME[item.name];
    if (detailIconUrl) {
      game.assets.createSprite(detailIconUrl, { width: 44, height: 44 })
        .then((sprite) => {
          if (content.destroyed || this.container.destroyed) {
            sprite.destroy();
            return;
          }
          sprite.position.set(innerW - 44, cy - 4);
          sprite.eventMode = 'none';
          content.addChild(sprite);
        })
        .catch(() => {});
    }

    cy += 28;

    // 品质 / 部位 / 淬炼等级
    const slotLine = new Text(
      `品质: ${qData.label}  部位: ${SLOT_LABELS[item.slot] || item.slot}  淬炼: +${item.refineLevel || 0}`,
      { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 14, fill: '#aaaaaa' }
    );
    slotLine.position.set(20, cy);
    content.addChild(slotLine);
    cy += 24;

    // 战力 + 基础战力 + 与当前同部位装备比较
    const currentEquipped = (game.state.get('equipment') || [])
      .find(e => e.slot === item.slot && e.id !== item.id);
    const itemPower = item.power || item.basePower || 0;
    const basePower = item.basePower != null ? item.basePower : itemPower;
    const currentPower = currentEquipped ? (currentEquipped.power || currentEquipped.basePower || 0) : 0;
    const diff = itemPower - currentPower;
    const diffStr = item.equipped ? '' : diff > 0 ? ` (+${diff})` : diff < 0 ? ` (${diff})` : ' (=)';

    const powerLine = new Text(
      `战力 ${itemPower}（基础 ${basePower}）${diffStr}`,
      { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 16, fill: '#ffc832', fontWeight: 'bold' }
    );
    powerLine.position.set(20, cy);
    content.addChild(powerLine);
    cy += 26;

    // 词缀列表（原样展示 affixes）
    if (item.affixes && item.affixes.length > 0) {
      const affixLabel = new Text('词缀:', {
        fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 13, fill: '#888888',
      });
      affixLabel.position.set(20, cy);
      content.addChild(affixLabel);
      cy += 20;

      item.affixes.forEach(affix => {
        const affixText = new Text(`  ${formatAffix(affix)}`, {
          fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 13, fill: '#cccccc',
        });
        affixText.position.set(20, cy);
        content.addChild(affixText);
        cy += 20;
      });
    }

    cy += 6;

    // 套装信息（档位效果取 desc；已激活档位以 getStats().activeSets 为准）
    if (item.setName) {
      const set = EQUIP_SETS[item.setName];
      const setCount = (game.state.get('inventory') || [])
        .filter(e => e.equipped && e.setName === item.setName).length;
      const totalPieces = set && set.bonus ? Math.max(...Object.keys(set.bonus).map(Number)) : 0;
      const activeTiers = new Set(
        (game.state.getStats().activeSets || [])
          .filter(a => a.name === item.setName)
          .map(a => a.required)
      );

      const setLabel = new Text(
        `套装: ${item.setName}（已穿戴 ${setCount}/${totalPieces || '?'}）`,
        { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 14, fill: '#aa88ff', fontWeight: 'bold' }
      );
      setLabel.position.set(20, cy);
      content.addChild(setLabel);
      cy += 22;

      // 套装档位效果
      if (set) {
        Object.entries(set.bonus).forEach(([required, tier]) => {
          const req = parseInt(required, 10);
          const isActive = activeTiers.has(req);
          const bonusText = new Text(
            `${req}件: ${tier.desc}${isActive ? '（已激活）' : ''}`,
            {
              fontFamily: 'Microsoft YaHei, sans-serif',
              fontSize: 12,
              fill: isActive ? '#44ff88' : '#666666',
            }
          );
          bonusText.position.set(30, cy);
          content.addChild(bonusText);
          cy += 18;
        });
      }
      cy += 6;
    }

    // 命中的流派标签
    const tags = this._getItemBuildTags(item);
    if (tags.length > 0) {
      const tagText = new Text(
        `流派: ${tags.map(t => `${t.icon}${t.name}${t.active ? '（已激活）' : ''}`).join(' ')}`,
        {
          fontFamily: 'Microsoft YaHei, sans-serif',
          fontSize: 13,
          fill: '#44ffff',
          wordWrap: true,
          breakWords: true,
          wordWrapWidth: innerW,
        }
      );
      tagText.position.set(20, cy);
      content.addChild(tagText);
      cy += tagText.height + 8;
    }

    // 分解收益预览（只读 data.js 的 DECOMPOSE_TABLE，不写死数值）
    const yieldLabel = new Text(
      `分解可得: ${this._decomposePreview(item)}`,
      { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 12, fill: '#888888' }
    );
    yieldLabel.position.set(20, cy);
    content.addChild(yieldLabel);
    cy += 30;

    // 操作按钮
    this._buildDetailButtons(content, item, cy, innerW);
  }

  /** 材料显示名（data.js MATERIALS） */
  _materialLabel(key) {
    const m = MATERIALS[key];
    return m ? `${m.icon}${m.name}` : key;
  }

  /** 奖励对象 → 文案 */
  _formatRewards(rewards = {}) {
    const parts = Object.entries(rewards)
      .filter(([, v]) => Number(v) > 0)
      .map(([k, v]) => `${this._materialLabel(k)}×${v}`);
    return parts.length > 0 ? parts.join(' ') : '无';
  }

  /** 分解基础收益预览（不含高淬炼返还概率） */
  _decomposePreview(item) {
    const base = DECOMPOSE_TABLE[item.quality] || {};
    const parts = Object.entries(base)
      .filter(([k, v]) => typeof v === 'number' && !k.startsWith('refund'))
      .map(([k, v]) => `${this._materialLabel(k)}×${v}`);
    return parts.length > 0 ? parts.join(' ') : '无';
  }

  /** 该装备命中的流派标签（词条 / 套装效果命中 BUILD_TAGS） */
  _getItemBuildTags(item) {
    const affixKeys = (item.affixes || [])
      .map(a => {
        const m = /^([a-zA-Z]+)/.exec(String(a).trim());
        return m ? m[1] : null;
      })
      .filter(Boolean);
    const setKeys = [];
    const set = item.setName ? EQUIP_SETS[item.setName] : null;
    if (set && set.bonus) {
      Object.values(set.bonus).forEach(tier => {
        Object.keys(tier.effects || {}).forEach(k => setKeys.push(k));
      });
    }
    const activeIds = new Set(
      game.state.getBuildTags().filter(t => t.active).map(t => t.id)
    );
    return BUILD_TAGS
      .filter(tag => tag.affixKeys.some(k => affixKeys.includes(k))
        || tag.setKeys.some(k => setKeys.includes(k)))
      .map(tag => ({ id: tag.id, name: tag.name, icon: tag.icon, active: activeIds.has(tag.id) }));
  }

  _buildDetailButtons(content, item, startY, innerW) {
    const isEquipped = !!item.equipped;
    const btnW = (innerW - 10) / 2;
    const btnH = 48;
    const btnY = startY;

    // 装备/卸下
    const equipBtn = createButton(
      isEquipped ? '卸下' : '装备',
      btnW, btnH,
      {
        bg: isEquipped ? 0x2a1a1a : 0x1a2a1a,
        border: isEquipped ? COLORS.RED : COLORS.GREEN,
        textColor: isEquipped ? '#ff4444' : '#44ff88',
        fontSize: 16,
      }
    );
    equipBtn.container.position.set(10, btnY);
    equipBtn.onClick(() => {
      if (isEquipped) {
        game.state.unequipItem(item.id);
        this.container.addChild(createToast(`已卸下 ${item.name}`));
      } else {
        const ok = game.state.equipItem(item);
        if (!ok) {
          this.container.addChild(createToast('无法装备该物品'));
          return;
        }
        game.audio?.play('sfx_equip');
        this.container.addChild(createToast(`已装备 ${item.name}`));
      }
      game.save.save();
      this._hideDetail();
      this._refreshAll();
    });
    content.addChild(equipBtn.container);

    // 分解（走 GameState.decomposeItem，数值来自 data.js DECOMPOSE_TABLE）
    const decomposeBtn = createButton('分解', btnW, btnH, {
      bg: 0x1a1a2a,
      border: COLORS.BLUE,
      textColor: '#4488ff',
      fontSize: 16,
    });
    decomposeBtn.container.position.set(10 + btnW + 10, btnY);
    decomposeBtn.onClick(() => {
      const r = game.state.decomposeItem(item.id);
      if (!r.ok) {
        this.container.addChild(createToast(r.reason || '无法分解'));
        return;
      }
      game.audio?.play('sfx_reward_claim');
      this.container.addChild(createToast(`分解获得 ${this._formatRewards(r.rewards)}`));
      game.save.save();
      this._hideDetail();
      this._refreshAll();
    });
    content.addChild(decomposeBtn.container);
  }

  /** 穿脱/分解后统一刷新 */
  _refreshAll() {
    this._refreshList();
    this._refreshDoll();
    this._refreshPower();
    this._refreshSetSummary();
    this._refreshCapacity();
  }

  /* ===================== 刷新纸娃娃 ===================== */

  _refreshDoll() {
    if (this._dollContainer) {
      // 记录原始z-index位置
      const idx = this._dollPanel && this._dollPanel.parent
        ? this.container.getChildIndex(this._dollPanel)
        : -1;
      // 移除旧面板并重建
      if (this._dollPanel && this._dollPanel.parent) {
        this._dollPanel.parent.removeChild(this._dollPanel);
        this._dollPanel.destroy({ children: true });
      }
      this._buildPaperDoll();
      // 恢复z-order，防止纸娃娃覆盖其他UI
      if (idx >= 0 && idx < this.container.children.length) {
        const newPanel = this._dollPanel;
        if (newPanel.parent) newPanel.parent.removeChild(newPanel);
        this.container.addChildAt(newPanel, idx);
      }
    }
  }

  _refreshPower() {
    const s = game.state.snapshot();
    if (this._powerText) {
      this._powerText.text = `战力 ${s.power.toLocaleString()}`;
    }
  }

  /* ===================== 套装汇总 ===================== */

  _buildSetSummary() {
    const summaryY = SCREEN_H - BOTTOM_NAV_H - 8 - 100;
    const { container: panel, content, setTitle } = createPanel(
      PANEL_PAD, summaryY, PANEL_W, 100, '套装总览'
    );
    this._setSummaryPanel = panel;
    this._setSummaryContent = content;
    this._setSummarySetTitle = setTitle;
    this._refreshSetSummary();
    this.container.addChild(panel);
  }

  /** 套装总览：当前激活档位以 getStats().activeSets 为准（面板高度有限，最多显示 2 行） */
  _refreshSetSummary() {
    this._setSummaryContent.removeChildren();

    const activeSets = game.state.getStats().activeSets || [];
    if (this._setSummarySetTitle) {
      this._setSummarySetTitle(activeSets.length > 0 ? `套装总览（${activeSets.length} 项激活）` : '套装总览');
    }

    if (activeSets.length > 0) {
      activeSets.slice(0, 2).forEach((a, i) => {
        const text = new Text(`${a.name} ${a.required}件: ${a.desc}`, {
          fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 13, fill: '#44ff88',
        });
        text.position.set(15, 2 + i * 22);
        this._setSummaryContent.addChild(text);
      });
      return;
    }

    // 无激活档位：展示已穿戴但未凑齐的套装进度
    const counts = {};
    (game.state.get('inventory') || []).forEach(e => {
      if (e.equipped && e.setName) counts[e.setName] = (counts[e.setName] || 0) + 1;
    });
    const setNames = Object.keys(counts);
    if (setNames.length === 0) {
      const noSet = new Text('暂无激活套装', {
        fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 14, fill: '#666666',
      });
      noSet.anchor.set(0.5, 0);
      noSet.position.set(PANEL_W / 2, 14);
      this._setSummaryContent.addChild(noSet);
      return;
    }

    setNames.slice(0, 2).forEach((setName, i) => {
      const set = EQUIP_SETS[setName];
      if (!set) return;
      const total = set.bonus ? Math.max(...Object.keys(set.bonus).map(Number)) : 0;
      const text = new Text(
        `${set.icon} ${setName} ${counts[setName]}/${total}（未激活）`,
        { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 13, fill: '#888888' }
      );
      text.position.set(15, 2 + i * 22);
      this._setSummaryContent.addChild(text);
    });
  }

  /* ===================== 底部导航 ===================== */

  _buildBottomNav() {
    const nav = createBottomNav('equip');
    nav.onTabChange((tab) => {
      if (tab !== 'equip') {
        game.scene.goto(tab === 'home' ? 'main' : tab);
      }
    });
    this.container.addChild(nav.container);
  }
}
