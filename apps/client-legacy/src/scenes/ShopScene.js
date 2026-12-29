/**
 * 商店场景 - 玄铁战纪
 * 分类Tab + 商品网格 + 购买弹窗 + 金币验证
 * 注意：永久属性物品(critTalisman, powerStone, qiGem)已作为严重平衡问题被移除
 */
import { Container, Graphics, Text } from 'pixi.js';
import { game } from '../main.js';
import { COLORS, FONT, SCREEN_W, SCREEN_H } from '../config/constants.js';
import { SHOP_ITEMS, CONSUMABLES, MATERIALS } from '../config/data.js';
import {
  CONSUMABLE_IMAGES,
  MATERIAL_IMAGES,
  PET_IMAGES,
  MOUNT_IMAGES,
} from '../config/assets.js';
import {
  createTopBar,
  createPanel,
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
const CONTENT_Y = TOP_BAR_H + TAB_BAR_H;
const GRID_COLS = 2;
const GRID_GAP = 14;
const GRID_PAD_X = 20;
const ITEM_CARD_W = (SCREEN_W - GRID_PAD_X * 2 - GRID_GAP) / GRID_COLS;
const ITEM_CARD_H = 200;

/* Category tabs（与 SHOP_ITEMS.category 一致） */
const CATEGORIES = [
  { id: 'consumable', label: '道具' },
  { id: 'material', label: '材料' },
  { id: 'pet', label: '宠物' },
  { id: 'mount', label: '坐骑' },
];

/** 商品占位图地址（按 category 取映射；取不到返回 null，保留原 emoji 兜底） */
function shopIconUrl(item) {
  if (!item) return null;
  if (item.category === 'consumable') return CONSUMABLE_IMAGES[item.id] || null;
  if (item.category === 'material') return MATERIAL_IMAGES[item.grant] || null;
  if (item.category === 'pet') return PET_IMAGES[item.grant] || null;
  if (item.category === 'mount') return MOUNT_IMAGES[item.grant] || null;
  return null;
}

/**
 * 把占位图叠到 emoji 文本所在位置（异步）
 * 加载成功时隐藏 emoji；映射缺失 / 加载失败 / 容器已销毁时保留原 emoji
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
   ShopScene
   ================================================================ */
export class ShopScene {
  constructor(app) {
    this.app = app;
    this.container = new Container();

    this._activeTab = 'consumable';
    this._tabButtons = [];
    this._scrollContainer = null;
    this._goldText = null;
    this._overlay = null;
    this._listeners = [];
    this._stockTexts = new Map();
  }

  /* ===================== Lifecycle ===================== */

  async onEnter() {
    this._buildBackground();
    this._buildTopBar();
    this._buildTabBar();
    this._buildItemGrid();
    this._bindListeners();
  }

  onExit() {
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
  }

  /* ===================== Top Bar ===================== */

  _buildTopBar() {
    const topBar = createTopBar('商店', true);
    topBar.onBack(() => game.scene.back());
    this.container.addChild(topBar.container);

    // Gold display
    const gold = game.state.get('gold') || 0;
    this._goldText = new Text(`💰 ${gold.toLocaleString()}`, {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 18,
      fill: '#ffc832',
      fontWeight: 'bold',
    });
    this._goldText.anchor.set(1, 0.5);
    this._goldText.position.set(SCREEN_W - 20, TOP_BAR_H / 2);
    this.container.addChild(this._goldText);
  }

  /* ===================== Tab Bar ===================== */

  _buildTabBar() {
    const tabBar = new Container();
    tabBar.position.set(0, TOP_BAR_H);

    // Background
    const bg = new Graphics();
    bg.beginFill(COLORS.BG_PANEL, 0.9);
    bg.lineStyle(1, COLORS.GOLD, 0.2);
    bg.drawRect(0, 0, SCREEN_W, TAB_BAR_H);
    bg.endFill();
    tabBar.addChild(bg);

    const tabW = SCREEN_W / CATEGORIES.length;

    CATEGORIES.forEach((cat, i) => {
      const tc = new Container();
      tc.eventMode = 'static';
      tc.cursor = 'pointer';
      tc.position.set(i * tabW, 0);

      // Touch area
      const hitArea = new Graphics();
      hitArea.beginFill(0xffffff, 0.001);
      hitArea.drawRect(0, 0, tabW, TAB_BAR_H);
      hitArea.endFill();
      tc.addChild(hitArea);

      // Label
      const label = new Text(cat.label, {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: 16,
        fill: '#888888',
        fontWeight: 'normal',
      });
      label.anchor.set(0.5);
      label.position.set(tabW / 2, TAB_BAR_H / 2 - 4);
      tc.addChild(label);

      // Active indicator line
      const indicator = new Graphics();
      indicator.beginFill(COLORS.GOLD, 1);
      indicator.drawRoundedRect(tabW / 2 - 20, TAB_BAR_H - 4, 40, 3, 1);
      indicator.endFill();
      indicator.visible = cat.id === this._activeTab;
      tc.addChild(indicator);

      tc.on('pointerdown', () => {
        tc.scale.set(0.95);
      });
      tc.on('pointerup', () => {
        tc.scale.set(1.0);
        this._setActiveTab(cat.id);
      });
      tc.on('pointerupoutside', () => {
        tc.scale.set(1.0);
      });

      tabBar.addChild(tc);
      this._tabButtons.push({ container: tc, label, indicator, tabId: cat.id });
    });

    this.container.addChild(tabBar);
    this._updateTabHighlight();
  }

  _setActiveTab(tabId) {
    this._activeTab = tabId;
    this._updateTabHighlight();
    this._rebuildGrid();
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

  /* ===================== Item Grid ===================== */

  _buildItemGrid() {
    this._rebuildGrid();
  }

  _rebuildGrid() {
    // Remove old scroll
    if (this._scrollContainer) {
      this.container.removeChild(this._scrollContainer);
      this._scrollContainer.destroy({ children: true });
      this._scrollContainer = null;
    }
    this._stockTexts = new Map();

    const scrollH = SCREEN_H - CONTENT_Y;
    const { container: scrollView, content } = createScrollView(SCREEN_W, scrollH);
    scrollView.position.set(0, CONTENT_Y);
    this._scrollContainer = scrollView;

    const inner = new Container();
    inner.x = GRID_PAD_X;
    content.addChild(inner);

    // Filter items by category
    const filtered = SHOP_ITEMS.filter(item => item.category === this._activeTab);

    if (filtered.length === 0) {
      const empty = new Text('暂无商品', {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: 18,
        fill: '#666666',
      });
      empty.anchor.set(0.5);
      empty.position.set(SCREEN_W / 2, 120);
      inner.addChild(empty);
    }

    let cursorY = 10;

    // Build grid rows
    for (let i = 0; i < filtered.length; i += GRID_COLS) {
      for (let col = 0; col < GRID_COLS; col++) {
        const idx = i + col;
        if (idx >= filtered.length) break;

        const item = filtered[idx];
        const card = this._createItemCard(item);
        card.position.set(col * (ITEM_CARD_W + GRID_GAP), cursorY);
        inner.addChild(card);
      }
      cursorY += ITEM_CARD_H + GRID_GAP;
    }

    this.container.addChild(scrollView);
  }

  /* ===================== Item Card ===================== */

  _createItemCard(item) {
    const card = new Container();
    card.eventMode = 'static';
    card.cursor = 'pointer';

    // Determine item quality for icon display
    const iconData = {
      icon: item.icon,
      quality: item.quality || 'green',
    };

    // Background
    const bg = new Graphics();
    bg.beginFill(COLORS.BG_CARD, 0.85);
    bg.lineStyle(1, 0x2a2a4a, 0.5);
    bg.drawRoundedRect(0, 0, ITEM_CARD_W, ITEM_CARD_H, 12);
    bg.endFill();
    card.addChild(bg);

    // Highlight
    const hl = new Graphics();
    hl.beginFill(0xffffff, 0.03);
    hl.drawRoundedRect(1, 1, ITEM_CARD_W - 2, ITEM_CARD_H * 0.3, 12);
    hl.endFill();
    card.addChild(hl);

    // Item icon
    const icon = new Text(item.icon, { fontSize: 40 });
    icon.anchor.set(0.5);
    icon.position.set(ITEM_CARD_W / 2, 50);
    card.addChild(icon);
    mountIconSprite(
      card, icon, shopIconUrl(item), 56,
      ITEM_CARD_W / 2 - 28, 22,
      () => !this.container.destroyed
    );

    // Item name
    const name = new Text(item.name, {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 15,
      fill: '#ffffff',
      fontWeight: 'bold',
    });
    name.anchor.set(0.5, 0);
    name.position.set(ITEM_CARD_W / 2, 80);
    card.addChild(name);

    // Description
    const desc = new Text(item.desc, {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 11,
      fill: '#888888',
      wordWrap: true,
      wordWrapWidth: ITEM_CARD_W - 20,
      align: 'center',
    });
    desc.anchor.set(0.5, 0);
    desc.position.set(ITEM_CARD_W / 2, 102);
    card.addChild(desc);

    // Price
    const currencyIcon = item.currency === 'jade' ? '💎' : '💰';
    const priceColor = item.currency === 'jade' ? '#aa44ff' : '#ffc832';
    const priceText = new Text(`${currencyIcon} ${item.price}`, {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 16,
      fill: priceColor,
      fontWeight: 'bold',
    });
    priceText.anchor.set(0.5, 0);
    priceText.position.set(ITEM_CARD_W / 2, 140);
    card.addChild(priceText);

    // 库存 / 限购 / 已拥有
    const stock = this._getStockInfo(item);
    const stockText = new Text(stock.text, {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 11,
      fill: stock.color,
    });
    stockText.anchor.set(0.5, 0);
    stockText.position.set(ITEM_CARD_W / 2, 164);
    card.addChild(stockText);
    this._stockTexts.set(item.id, stockText);

    // Interaction
    card.on('pointerdown', () => {
      bg.tint = 0xaaaaaa;
    });
    card.on('pointerup', () => {
      bg.tint = 0xffffff;
      this._showPurchasePopup(item);
    });
    card.on('pointerupoutside', () => {
      bg.tint = 0xffffff;
    });

    return card;
  }

  /* ===================== Purchase Popup ===================== */

  _showPurchasePopup(item) {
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
    const PANEL_W = 480;
    const PANEL_H = 440;
    const px = (SCREEN_W - PANEL_W) / 2;
    const py = (SCREEN_H - PANEL_H) / 2;

    const panel = new Graphics();
    panel.beginFill(COLORS.BG_PANEL, 0.95);
    panel.lineStyle(2, COLORS.GOLD, 0.8);
    panel.drawRoundedRect(px, py, PANEL_W, PANEL_H, 16);
    panel.endFill();
    overlay.addChild(panel);

    // Close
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

    // Title
    const title = new Text('购买确认', {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 22,
      fill: '#ffc832',
      fontWeight: 'bold',
    });
    title.anchor.set(0.5, 0);
    title.position.set(SCREEN_W / 2, py + 18);
    overlay.addChild(title);

    // Item icon
    const icon = new Text(item.icon, { fontSize: 52 });
    icon.anchor.set(0.5, 0);
    icon.position.set(SCREEN_W / 2, py + 54);
    overlay.addChild(icon);
    mountIconSprite(
      overlay, icon, shopIconUrl(item), 56,
      SCREEN_W / 2 - 28, py + 54,
      () => !this.container.destroyed
    );

    // Item name
    const name = new Text(item.name, {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 20,
      fill: '#ffffff',
      fontWeight: 'bold',
    });
    name.anchor.set(0.5, 0);
    name.position.set(SCREEN_W / 2, py + 114);
    overlay.addChild(name);

    // Description
    const desc = new Text(item.desc, {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 14,
      fill: '#aaaaaa',
      wordWrap: true,
      wordWrapWidth: PANEL_W - 60,
      align: 'center',
    });
    desc.anchor.set(0.5, 0);
    desc.position.set(SCREEN_W / 2, py + 144);
    overlay.addChild(desc);

    // Quantity selector
    let quantity = 1;
    const maxQty = this._getMaxQty(item);

    const qtyLabel = new Text('数量:', {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 16,
      fill: '#cccccc',
    });
    qtyLabel.anchor.set(0.5);
    qtyLabel.position.set(SCREEN_W / 2 - 100, py + 210);
    overlay.addChild(qtyLabel);

    // Minus button
    const minusBtn = createButton('-', 50, 44, {
      bg: COLORS.BG_CARD,
      border: 0x666666,
      textColor: '#ffffff',
      fontSize: 22,
    });
    minusBtn.container.position.set(SCREEN_W / 2 - 75, py + 188);
    overlay.addChild(minusBtn.container);

    // Quantity display
    const qtyText = new Text(`${quantity}`, {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 22,
      fill: '#ffffff',
      fontWeight: 'bold',
    });
    qtyText.anchor.set(0.5);
    qtyText.position.set(SCREEN_W / 2, py + 210);
    overlay.addChild(qtyText);

    // Plus button
    const plusBtn = createButton('+', 50, 44, {
      bg: COLORS.BG_CARD,
      border: 0x666666,
      textColor: '#ffffff',
      fontSize: 22,
    });
    plusBtn.container.position.set(SCREEN_W / 2 + 25, py + 188);
    overlay.addChild(plusBtn.container);

    // Total price
    const currencyIcon = item.currency === 'jade' ? '💎' : '💰';
    const priceColor = item.currency === 'jade' ? '#aa44ff' : '#ffc832';
    const totalText = new Text(`总计: ${currencyIcon} ${item.price * quantity}`, {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 20,
      fill: priceColor,
      fontWeight: 'bold',
    });
    totalText.anchor.set(0.5, 0);
    totalText.position.set(SCREEN_W / 2, py + 250);
    overlay.addChild(totalText);

    // Player's gold/jade
    const playerGold = item.currency === 'jade'
      ? game.state.get('jade') || 0
      : game.state.get('gold') || 0;
    const balanceLabel = item.currency === 'jade' ? '仙玉' : '金币';
    const balanceText = new Text(
      `当前${balanceLabel}: ${playerGold.toLocaleString()}`,
      {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: 14,
        fill: '#888888',
      }
    );
    balanceText.anchor.set(0.5, 0);
    balanceText.position.set(SCREEN_W / 2, py + 280);
    overlay.addChild(balanceText);

    // 限购 / 已拥有提示
    const stock = this._getStockInfo(item);
    const stockText = new Text(stock.text, {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 13,
      fill: stock.color,
    });
    stockText.anchor.set(0.5, 0);
    stockText.position.set(SCREEN_W / 2, py + 306);
    overlay.addChild(stockText);

    // Update function
    const updateQty = () => {
      const canAfford = Math.floor(playerGold / item.price);
      quantity = Math.max(1, Math.min(quantity, maxQty, canAfford));
      qtyText.text = `${quantity}`;
      totalText.text = `总计: ${currencyIcon} ${item.price * quantity}`;
      const affordable = playerGold >= item.price * quantity;
      totalText.style.fill = affordable ? priceColor : '#ff4444';
    };

    minusBtn.onClick(() => {
      if (quantity > 1) { quantity--; updateQty(); }
    });
    plusBtn.onClick(() => {
      if (quantity < maxQty) { quantity++; updateQty(); }
    });

    // Confirm button
    const confirmBtn = createButton('确认购买', PANEL_W - 60, 54, {
      bg: 0x223300,
      border: COLORS.GOLD,
      textColor: '#ffc832',
      fontSize: 20,
    });
    confirmBtn.container.position.set(px + 30, py + PANEL_H - 74);
    confirmBtn.onClick(() => {
      this._executePurchase(item, quantity, overlay);
    });
    overlay.addChild(confirmBtn.container);

    this._overlay = overlay;
    this.container.addChild(overlay);

    updateQty();
  }

  /* ===================== Execute Purchase ===================== */

  _executePurchase(item, quantity, overlay) {
    // 宠物 / 坐骑：已拥有则不再出售
    if (item.category === 'pet' && game.state.hasPet(item.grant)) {
      this.container.addChild(createToast('已拥有该宠物'));
      return;
    }
    if (item.category === 'mount' && game.state.hasMount(item.grant)) {
      this.container.addChild(createToast('已拥有该坐骑'));
      return;
    }

    // 每日限购
    if (item.dailyLimit) {
      const left = item.dailyLimit - this._getDailyBought(item);
      if (quantity > left) {
        this.container.addChild(createToast(
          left > 0 ? `今日限购 ${item.dailyLimit} 个，还可购买 ${left} 个` : '今日已售罄'
        ));
        return;
      }
    }

    // 发放前校验商品配置，避免扣款后无法发放
    if (!this._canGrant(item)) {
      this.container.addChild(createToast('商品配置异常，无法购买'));
      return;
    }

    const totalCost = item.price * quantity;
    const currencyKey = item.currency === 'jade' ? 'jade' : 'gold';
    const balance = game.state.get(currencyKey) || 0;
    if (balance < totalCost) {
      this.container.addChild(createToast(item.currency === 'jade' ? '仙玉不足！' : '金币不足！'));
      return;
    }
    // 直接扣款：addGold 会套用金币加成倍率，不能用于扣费
    game.state.set(currencyKey, balance - totalCost);

    if (!this._grantItem(item, quantity)) {
      game.state.set(currencyKey, (game.state.get(currencyKey) || 0) + totalCost);
      this.container.addChild(createToast('购买失败，货币已退还'));
      this._refreshGold();
      return;
    }

    // 每日限购计数（dailyCounters.shop_<id>）
    for (let i = 0; i < quantity; i++) {
      game.state.addDailyProgress('shop_' + item.id, 1);
    }

    // Close popup
    this._removeOverlay();

    // Show toast
    const currencyName = item.currency === 'jade' ? '仙玉' : '金币';
    this.container.addChild(
      createToast(`购买成功！${item.name} x${quantity}，花费 ${totalCost} ${currencyName}`)
    );

    // Refresh gold display
    this._refreshGold();
    this._refreshStockTexts();

    // Save
    game.save.save();
  }

  /* ===================== Grant Item ===================== */

  /** 今日已购数量（dailyCounters['shop_' + id]） */
  _getDailyBought(item) {
    const counters = game.state.get('dailyCounters') || {};
    return counters['shop_' + item.id] || 0;
  }

  /** 商品卡片 / 弹窗的库存文案 */
  _getStockInfo(item) {
    if (item.category === 'pet' || item.category === 'mount') {
      const owned = item.category === 'pet'
        ? game.state.hasPet(item.grant)
        : game.state.hasMount(item.grant);
      return owned
        ? { text: '已拥有', color: '#44ff88' }
        : { text: '限购: 1', color: '#666666' };
    }
    if (item.dailyLimit) {
      const left = Math.max(0, item.dailyLimit - this._getDailyBought(item));
      return {
        text: `今日剩余: ${left}/${item.dailyLimit}`,
        color: left > 0 ? '#44ff88' : '#ff6666',
      };
    }
    return { text: '库存: 充足', color: '#666666' };
  }

  /** 单次购买数量上限 */
  _getMaxQty(item) {
    if (item.category === 'pet' || item.category === 'mount') return 1;
    if (item.dailyLimit) return Math.max(0, item.dailyLimit - this._getDailyBought(item));
    return 99;
  }

  /** 商品配置校验 */
  _canGrant(item) {
    if (item.category === 'consumable') return !!CONSUMABLES[item.id];
    if (item.category === 'material') return !!MATERIALS[item.grant];
    if (item.category === 'pet' || item.category === 'mount') return !!item.grant;
    return false;
  }

  /** 按 category 发放：消耗品独立计数 / 材料进材料字段 / 宠物坐骑进已拥有列表 */
  _grantItem(item, quantity) {
    switch (item.category) {
      case 'consumable': {
        let ok = true;
        for (let i = 0; i < quantity; i++) {
          ok = game.state.addConsumable(item.id, 1) && ok;
        }
        return ok;
      }
      case 'material': {
        for (let i = 0; i < quantity; i++) {
          game.state.addMaterial(item.grant, 1);
        }
        return true;
      }
      case 'pet':
        return game.state.acquirePet(item.grant);
      case 'mount':
        return game.state.acquireMount(item.grant);
      default:
        return false;
    }
  }

  /** 购买后刷新卡片库存文案（不重建网格，保留滚动位置） */
  _refreshStockTexts() {
    if (!this._stockTexts) return;
    this._stockTexts.forEach((text, itemId) => {
      const item = SHOP_ITEMS.find(i => i.id === itemId);
      if (!item || text.destroyed) return;
      const stock = this._getStockInfo(item);
      text.text = stock.text;
      text.style.fill = stock.color;
    });
  }

  /* ===================== Refresh ===================== */

  _refreshGold() {
    if (this._goldText) {
      this._goldText.text = `💰 ${(game.state.get('gold') || 0).toLocaleString()}`;
    }
  }

  /* ===================== Event Listeners ===================== */

  _bindListeners() {
    const unsub = game.events.on('state:gold', () => this._refreshGold());
    this._listeners.push(unsub);
  }

  _unbindListeners() {
    this._listeners.forEach(fn => { if (typeof fn === 'function') fn(); });
    this._listeners = [];
  }

  /* ===================== Overlay ===================== */

  _removeOverlay() {
    if (this._overlay) {
      if (this._overlay.parent) {
        this._overlay.parent.removeChild(this._overlay);
      }
      this._overlay.destroy({ children: true });
      this._overlay = null;
    }
  }
}
