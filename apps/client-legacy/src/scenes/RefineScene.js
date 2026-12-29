/**
 * 淬炼场景 - 玄铁战纪
 * 装备淬炼强化、成功率计算、动画效果、历史记录
 * 画布 750x1334 竖屏
 */
import { Container, Graphics, Text } from 'pixi.js';
import { game } from '../main.js';
import { COLORS, FONT, SCREEN_W, SCREEN_H, QUALITY, REFINE } from '../config/constants.js';
import { createTopBar, createPanel, createButton, createItemIcon, createProgressBar, createToast } from '../display/UIComponents.js';
import { EQUIP_IMAGE_BY_NAME } from '../config/assets.js';

/* ================================================================
   布局常量
   ================================================================ */
const TOP_BAR_H = 80;
const BOTTOM_NAV_H = 90;
const PANEL_PAD = 20;
const PANEL_W = SCREEN_W - PANEL_PAD * 2;
const ICON_AREA_H = 260;
const INFO_PANEL_H = 224; // 容纳 当前/下一级/成功率/进度条/消耗/失败处理/祝福值 七行
const HISTORY_PANEL_H = 140;
const MAX_REFINE_HISTORY = 5;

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
   RefineScene
   ================================================================ */
export class RefineScene {
  constructor(app) {
    this.app = app;
    this.container = new Container();

    // UI 引用
    this._iconContainer = null;
    this._itemNameText = null;
    this._refineLevelText = null;
    this._powerText = null;
    this._infoContent = null;
    this._historyContent = null;
    this._refineBtn = null;
    this._infoBtn = null;
    this._stonesCountText = null;
    this._stonesDisplay = null;
    this._animationLayer = null;

    // 状态
    this._selectedItem = null;
    this._refineHistory = [];
    this._isAnimating = false;
    this._timeouts = [];
    this._ticker = null;
  }

  /* ===================== 生命周期 ===================== */

  async onEnter() {
    this._buildBackground();
    this._buildTopBar();
    this._buildAnimationLayer();
    this._buildEquipmentSlot();
    this._buildRefineInfoPanel();
    this._buildRefineHistory();
    this._buildActionButtons();
    this._buildMaterialDisplay();

    // 默认选中第一件已装备的物品
    this._autoSelectFirst();
  }

  onExit() {
    if (this._ticker) {
      this.app.ticker.remove(this._ticker);
      this._ticker = null;
    }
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

    // 淬炼氛围光效（火焰色调）
    const glowTop = new Graphics();
    glowTop.beginFill(0x2a1a0a, 0.2);
    glowTop.drawEllipse(SCREEN_W / 2, 300, 350, 200);
    glowTop.endFill();
    this.container.addChild(glowTop);
  }

  /* ===================== 动画层 ===================== */

  _buildAnimationLayer() {
    this._animationLayer = new Container();
    this.container.addChild(this._animationLayer);
  }

  /* ===================== 顶栏 ===================== */

  _buildTopBar() {
    const topBar = createTopBar('淬炼', true);
    topBar.onBack(() => game.scene.goto('equip'));
    this.container.addChild(topBar.container);

    // 淬炼石显示（右上角）
    const stones = game.state.get('refineStones') || 0;
    const stonesContainer = new Container();
    stonesContainer.position.set(SCREEN_W - 160, TOP_BAR_H / 2);

    const stonesText = new Text(
      `💎 ${stones}`,
      { ...FONT.GOLD, fontSize: 16 }
    );
    stonesText.anchor.set(0, 0.5);
    stonesContainer.addChild(stonesText);

    this.container.addChild(stonesContainer);
    this._stonesDisplay = stonesText;
  }

  /* ===================== 装备槽位（中心展示） ===================== */

  _buildEquipmentSlot() {
    const slotY = TOP_BAR_H + 15;
    const { container: panel, content } = createPanel(
      PANEL_PAD, slotY, PANEL_W, ICON_AREA_H, '淬炼装备'
    );
    this._iconContainer = content;

    const centerX = PANEL_W / 2;

    // 物品名称
    this._itemNameText = new Text('', {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 18,
      fill: '#ffffff',
      fontWeight: 'bold',
    });
    this._itemNameText.anchor.set(0.5, 0);
    this._itemNameText.position.set(centerX, 16);
    content.addChild(this._itemNameText);

    // 淬炼等级大字
    this._refineLevelText = new Text('', {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 36,
      fill: '#ffc832',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 3,
    });
    this._refineLevelText.anchor.set(0.5, 0);
    this._refineLevelText.position.set(centerX, 40);
    content.addChild(this._refineLevelText);

    // 品质光圈 + 物品图标
    this._itemGlow = new Graphics();
    this._itemGlow.position.set(centerX, 130);
    content.addChild(this._itemGlow);

    this._itemIconDisplay = new Container();
    this._itemIconDisplay.position.set(centerX - 36, 94);
    content.addChild(this._itemIconDisplay);

    // 战力
    this._powerText = new Text('', {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 16,
      fill: '#ffc832',
    });
    this._powerText.anchor.set(0.5, 0);
    this._powerText.position.set(centerX, 180);
    content.addChild(this._powerText);

    // 选择提示（无装备时）
    this._selectHint = new Text('点击选择装备进行淬炼', {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 14,
      fill: '#666666',
    });
    this._selectHint.anchor.set(0.5, 0.5);
    this._selectHint.position.set(centerX, 130);
    this._selectHint.visible = false;
    content.addChild(this._selectHint);

    // 点击打开选择
    const hitArea = new Graphics();
    hitArea.beginFill(0xffffff, 0.001);
    hitArea.drawRect(0, 0, PANEL_W, ICON_AREA_H - 48);
    hitArea.endFill();
    hitArea.eventMode = 'static';
    hitArea.cursor = 'pointer';
    hitArea.position.set(0, 48);
    hitArea.on('pointerup', () => this._showItemSelector());
    content.addChild(hitArea);

    this.container.addChild(panel);
    this._startIdleGlow();
  }

  /* ===================== 待机光效 ===================== */

  _startIdleGlow() {
    const glow = this._itemGlow;
    if (!glow) return;

    const tick = () => {
      if (!this._ticker) return;
      const t = performance.now() * 0.002;
      const pulse = 0.15 + Math.sin(t) * 0.08;
      glow.clear();

      if (this._selectedItem) {
        const qData = QUALITY[this._selectedItem.quality] || QUALITY.white;
        glow.beginFill(qData.glow, pulse);
        glow.drawCircle(0, 0, 42);
        glow.endFill();
      }
    };
    this._ticker = tick;
    this.app.ticker.add(tick);
  }

  /* ===================== 自动选择 ===================== */

  _autoSelectFirst() {
    const equipped = game.state.get('equipment') || [];
    if (equipped.length > 0) {
      this._selectItem(equipped[0]);
    } else {
      this._selectHint.visible = true;
    }
  }

  /* ===================== 选择装备 ===================== */

  /** 取状态里的权威物品对象（避免持有过期副本） */
  _resolveItem(item) {
    if (!item) return null;
    const inv = game.state.get('inventory') || [];
    return inv.find(e => e.id === item.id) || item;
  }

  _selectItem(item) {
    this._selectedItem = this._resolveItem(item);
    this._selectHint.visible = false;
    this._refreshDisplay();
  }

  _refreshDisplay() {
    const item = this._selectedItem;
    if (!item) return;

    const qData = QUALITY[item.quality] || QUALITY.white;
    const centerX = PANEL_W / 2;

    // 名称（品质色）
    const nameColor = `#${qData.color.toString(16).padStart(6, '0')}`;
    this._itemNameText.text = item.name;
    this._itemNameText.style.fill = nameColor;

    // 淬炼等级
    const level = item.refineLevel || 0;
    this._refineLevelText.text = level > 0 ? `+${level}` : '+0';

    // 图标
    this._itemIconDisplay.removeChildren();
    const icon = createItemIcon(
      { icon: item.icon, quality: item.quality, refineLevel: item.refineLevel },
      72
    );
    this._itemIconDisplay.addChild(icon);
    mountEquipImage(icon, EQUIP_IMAGE_BY_NAME[item.name], 68, () => !this.container.destroyed);

    // 战力（按淬炼表口径：basePower × POWER_PCT[level] / 100）
    this._powerText.text = `战力 ${this._powerAt(item, level)}`;

    // 更新信息面板
    this._refreshInfoPanel();
    this._refreshStonesDisplay();
  }

  /* ===================== 淬炼信息面板 ===================== */

  _buildRefineInfoPanel() {
    const infoY = TOP_BAR_H + 15 + ICON_AREA_H + 8;
    const { container: panel, content } = createPanel(
      PANEL_PAD, infoY, PANEL_W, INFO_PANEL_H, '淬炼信息'
    );
    this._infoContent = content;
    this.container.addChild(panel);
  }

  _refreshInfoPanel() {
    this._infoContent.removeChildren();
    const item = this._selectedItem;
    if (!item) return;

    const level = item.refineLevel || 0;
    const isMax = level >= REFINE.MAX_LEVEL;
    const currentPower = this._powerAt(item, level);
    const nextPower = isMax ? currentPower : this._powerAt(item, level + 1);
    const powerGain = nextPower - currentPower;

    // 成功率（查表：REFINE.SUCCESS_RATES，下标为当前等级）
    const successRate = this._calcSuccessRate(level, item);
    const rateColor = successRate > 70 ? '#44ff88' : successRate >= 40 ? '#ffc832' : '#ff4444';

    // 消耗（查表：REFINE.STONE_COSTS / GOLD_COSTS）
    const stoneCost = this._calcStoneCost(level);
    const goldCost = this._calcGoldCost(level);

    const innerW = PANEL_W - 40;
    let cy = 8;

    // 当前状态
    const currentLabel = new Text(
      `当前: +${level}  战力 ${currentPower}`,
      { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 15, fill: '#cccccc' }
    );
    currentLabel.position.set(20, cy);
    this._infoContent.addChild(currentLabel);
    cy += 24;

    // 下一级
    const nextLabel = new Text(
      isMax
        ? '已达淬炼上限 +15'
        : `下一级: +${level + 1}  战力 ${nextPower} (+${powerGain})`,
      { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 15, fill: isMax ? '#ff8844' : '#44ff88' }
    );
    nextLabel.position.set(20, cy);
    this._infoContent.addChild(nextLabel);
    cy += 24;

    // 成功率
    const rateLabel = new Text(
      isMax ? '成功率: —' : `成功率: ${Math.floor(successRate)}%`,
      { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 16, fill: rateColor, fontWeight: 'bold' }
    );
    rateLabel.position.set(20, cy);
    this._infoContent.addChild(rateLabel);
    cy += 24;

    // 成功率条
    const rateBar = createProgressBar(innerW, 16, successRate, 100, rateColor);
    rateBar.container.position.set(20, cy);
    this._infoContent.addChild(rateBar.container);
    cy += 26;

    // 消耗
    const costLabel = new Text(
      isMax ? '消耗: —' : `消耗: ${stoneCost} 淬炼石 + ${goldCost} 金币`,
      { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 15, fill: '#888888' }
    );
    costLabel.position.set(20, cy);
    this._infoContent.addChild(costLabel);
    cy += 24;

    // 失败处理（构筑「淬炼失败保护」按概率免除降级）
    const failText = this._getFailText(level);
    const saveRate = game.state.get('refineSave') || 0;
    const failLabel = new Text(
      saveRate > 0
        ? `失败: ${failText}（保护 ${Math.floor(saveRate * 100)}% 免除降级）`
        : `失败: ${failText}`,
      { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 13, fill: '#ff6666' }
    );
    failLabel.position.set(20, cy);
    this._infoContent.addChild(failLabel);
    cy += 22;

    // 祝福值（目标 +10 以上生效）
    const targetLevel = level + 1;
    if (targetLevel >= 10 && targetLevel <= REFINE.MAX_LEVEL) {
      const blessing = item.blessing || 0;
      const threshold = this._getBlessingThreshold(targetLevel);
      const blessText = blessing >= threshold
        ? `祝福值 ${blessing}/${threshold}：下次淬炼必成`
        : `祝福值 ${blessing}/${threshold}：失败+${REFINE.BLESSING_PER_FAIL}`;
      const blessLabel = new Text(
        blessText,
        { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 13, fill: '#44ffff' }
      );
      blessLabel.position.set(20, cy);
      this._infoContent.addChild(blessLabel);
    }
  }

  /** 基础战力：优先取 basePower；旧存档缺失时按当前淬炼等级反推 */
  _basePowerOf(item) {
    if (typeof item.basePower === 'number' && item.basePower > 0) return item.basePower;
    const lv = Math.max(0, Math.min(item.refineLevel || 0, REFINE.MAX_LEVEL));
    const pct = REFINE.POWER_PCT[lv] || 100;
    return Math.round((item.power || 0) * 100 / pct);
  }

  /** 淬炼后战力 = basePower × POWER_PCT[level] / 100（下标=淬炼等级） */
  _powerAt(item, level) {
    const lv = Math.max(0, Math.min(level, REFINE.MAX_LEVEL));
    return Math.floor(this._basePowerOf(item) * REFINE.POWER_PCT[lv] / 100);
  }

  /** 祝福值阈值按"目标等级"（+10..+15）查表，对应文档 §7.4 的 30/50/80/120/180/260 */
  _getBlessingThreshold(targetLevel) {
    return REFINE.BLESSING_THRESHOLDS[targetLevel] ?? REFINE.BLESSING_THRESHOLDS[REFINE.MAX_LEVEL];
  }

  _calcSuccessRate(level, item) {
    if (level >= REFINE.MAX_LEVEL) return 0;
    // 祝福值满值时下一次必成
    const targetLevel = level + 1;
    if (targetLevel >= 10 && item && (item.blessing || 0) >= this._getBlessingThreshold(targetLevel)) {
      return 100;
    }
    return REFINE.SUCCESS_RATES[level] ?? REFINE.SUCCESS_RATES[REFINE.SUCCESS_RATES.length - 1];
  }

  _calcStoneCost(level) {
    if (level >= REFINE.MAX_LEVEL) return 0;
    return REFINE.STONE_COSTS[level] ?? REFINE.STONE_COSTS[REFINE.STONE_COSTS.length - 1];
  }

  _calcGoldCost(level) {
    if (level >= REFINE.MAX_LEVEL) return 0;
    return REFINE.GOLD_COSTS[level] ?? REFINE.GOLD_COSTS[REFINE.GOLD_COSTS.length - 1];
  }

  /** 失败处理：+7~+9 退回+6；+10~+12 降1级；+13~+15 退回+12 */
  _getFailLevel(level) {
    if (REFINE.FAIL_BACK_TO_6.includes(level)) return 6;
    if (REFINE.FAIL_DOWN_ONE.includes(level)) return level - 1;
    if (REFINE.FAIL_BACK_TO_12.includes(level)) return 12;
    return level;
  }

  _getFailText(level) {
    if (REFINE.FAIL_BACK_TO_6.includes(level)) return '退回 +6';
    if (REFINE.FAIL_DOWN_ONE.includes(level)) return '降 1 级';
    if (REFINE.FAIL_BACK_TO_12.includes(level)) return '退回 +12';
    return '无（+6 以下必成）';
  }

  /* ===================== 淬炼历史 ===================== */

  _buildRefineHistory() {
    const historyY = TOP_BAR_H + 15 + ICON_AREA_H + 8 + INFO_PANEL_H + 8;
    const { container: panel, content } = createPanel(
      PANEL_PAD, historyY, PANEL_W, HISTORY_PANEL_H, '淬炼记录'
    );
    this._historyContent = content;

    const noHistory = new Text('暂无淬炼记录', {
      fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 14, fill: '#666666',
    });
    noHistory.anchor.set(0.5, 0);
    noHistory.position.set(PANEL_W / 2, 20);
    content.addChild(noHistory);

    this.container.addChild(panel);
  }

  _refreshHistory() {
    this._historyContent.removeChildren();

    if (this._refineHistory.length === 0) {
      const noHistory = new Text('暂无淬炼记录', {
        fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 14, fill: '#666666',
      });
      noHistory.anchor.set(0.5, 0);
      noHistory.position.set(PANEL_W / 2, 20);
      this._historyContent.addChild(noHistory);
      return;
    }

    this._refineHistory.forEach((entry, i) => {
      const color = entry.success ? '#44ff88' : '#ff4444';
      const icon = entry.success ? '✅' : '❌';
      const label = entry.success
        ? `成功 +${entry.from}→+${entry.to}`
        : entry.downgraded
          ? `失败 +${entry.from}→+${entry.to}`
          : entry.protected
            ? `失败 +${entry.from} (保护生效，未降级)`
            : `失败 +${entry.from} (未降级)`;

      const text = new Text(`${icon} ${label}`, {
        fontFamily: 'Microsoft YaHei, sans-serif',
        fontSize: 14,
        fill: color,
      });
      text.position.set(20, 8 + i * 24);
      this._historyContent.addChild(text);
    });
  }

  /* ===================== 操作按钮 ===================== */

  _buildActionButtons() {
    const btnY = TOP_BAR_H + 15 + ICON_AREA_H + 8 + INFO_PANEL_H + 8 + HISTORY_PANEL_H + 12;
    const btnW = (PANEL_W - 20) / 2;
    const btnH = 56;

    // 淬炼按钮
    this._refineBtn = createButton('🔨 淬炼', btnW, btnH, {
      bg: 0x332200,
      border: COLORS.GOLD,
      textColor: '#ffc832',
      fontSize: 20,
    });
    this._refineBtn.container.position.set(PANEL_PAD, btnY);
    this._refineBtn.onClick(() => this._doRefine());
    this.container.addChild(this._refineBtn.container);

    // 信息按钮
    this._infoBtn = createButton('📊 信息', btnW, btnH, {
      bg: 0x1a1a2a,
      border: COLORS.BLUE,
      textColor: '#4488ff',
      fontSize: 18,
    });
    this._infoBtn.container.position.set(PANEL_PAD + btnW + 20, btnY);
    this._infoBtn.onClick(() => this._showRefineInfo());
    this.container.addChild(this._infoBtn.container);
  }

  /* ===================== 材料显示 ===================== */

  _buildMaterialDisplay() {
    const matY = SCREEN_H - BOTTOM_NAV_H - 50;
    const mat = new Container();
    mat.position.set(PANEL_PAD, matY);

    const stones = game.state.get('refineStones') || 0;
    this._stonesCountText = new Text(
      `💎 淬炼石: ${stones}`,
      { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 16, fill: '#4488ff' }
    );
    mat.addChild(this._stonesCountText);

    // 快捷分解链接
    const decompLink = new Text(
      '← 分解装备获取',
      { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 13, fill: '#666666' }
    );
    decompLink.position.set(200, 2);
    decompLink.eventMode = 'static';
    decompLink.cursor = 'pointer';
    decompLink.on('pointerup', () => game.scene.goto('equip'));
    mat.addChild(decompLink);

    this.container.addChild(mat);
  }

  _refreshStonesDisplay() {
    const stones = game.state.get('refineStones') || 0;
    if (this._stonesDisplay) {
      this._stonesDisplay.text = `💎 ${stones}`;
    }
    if (this._stonesCountText) {
      this._stonesCountText.text = `💎 淬炼石: ${stones}`;
    }
  }

  /* ===================== 淬炼逻辑 ===================== */

  _doRefine() {
    if (this._isAnimating) return;
    const item = this._selectedItem;
    if (!item) {
      this._showToast('请先选择装备');
      return;
    }

    const level = item.refineLevel || 0;
    if (level >= REFINE.MAX_LEVEL) {
      this._showToast('已达淬炼上限 +15');
      return;
    }

    const stoneCost = this._calcStoneCost(level);
    const goldCost = this._calcGoldCost(level);
    const stones = game.state.get('refineStones') || 0;
    const gold = game.state.get('gold') || 0;

    if (stones < stoneCost) {
      this._showToast('淬炼石不足！');
      return;
    }
    if (gold < goldCost) {
      this._showToast('金币不足！');
      return;
    }

    this._isAnimating = true;
    this._setButtonsEnabled(false);

    // 扣除材料
    game.state.update({
      refineStones: stones - stoneCost,
      gold: gold - goldCost,
    });
    // 每次淬炼（含失败）计入每日进度
    game.state.addDailyProgress('refine', 1);
    this._refreshStonesDisplay();

    // 计算结果（成功率只来自文档表 / 祝福值保底，不含构筑的 refineSave 加成）
    const successRate = this._calcSuccessRate(level, item);
    const success = Math.random() * 100 < successRate;

    // 播放动画
    this._playRefineAnimation(success, level, () => {
      this._applyRefineResult(item, success, level);
    });
  }

  _applyRefineResult(item, success, level) {
    const target = this._resolveItem(item);
    this._selectedItem = target;

    if (success) {
      game.audio?.play('sfx_refine_success');
      // 成功：按累计百分比表重算战力，避免每级 ×1.05 的浮点累积
      const newLevel = Math.min(level + 1, REFINE.MAX_LEVEL);
      const newPower = this._powerAt(target, newLevel); // 先按旧等级取基准战力
      target.refineLevel = newLevel;
      target.power = newPower;
      target.blessing = 0; // 成功后祝福值清零

      this._refineHistory.unshift({
        success: true,
        from: level,
        to: newLevel,
        downgraded: false,
      });

      this._showToast(`淬炼成功！+${newLevel}`);
    } else {
      game.audio?.play('sfx_refine_fail');
      // 失败：构筑「淬炼失败保护」命中则免除降级，否则按分段规则处理
      const saveRate = game.state.get('refineSave') || 0;
      const protectedByBuild = saveRate > 0 && Math.random() < saveRate;
      const newLevel = protectedByBuild ? level : this._getFailLevel(level);
      const newPower = this._powerAt(target, newLevel); // 先按旧等级取基准战力
      target.refineLevel = newLevel;
      target.power = newPower;

      // 祝福值：目标 +10 以上（即本等级 level>=9）每次失败 +2，封顶到该目标阈值
      const targetLevel = level + 1;
      if (targetLevel >= 10 && targetLevel <= REFINE.MAX_LEVEL) {
        const threshold = this._getBlessingThreshold(targetLevel);
        target.blessing = Math.min(threshold, (target.blessing || 0) + REFINE.BLESSING_PER_FAIL);
      }

      const downgraded = newLevel !== level;
      this._refineHistory.unshift({
        success: false,
        from: level,
        to: newLevel,
        downgraded,
        protected: protectedByBuild,
      });

      if (downgraded) {
        this._showToast(`淬炼失败... 降至 +${newLevel}`);
      } else if (protectedByBuild) {
        this._showToast('淬炼失败... 淬炼失败保护生效，等级保留');
      } else {
        this._showToast('淬炼失败...');
      }
    }

    // 保留最近记录
    if (this._refineHistory.length > MAX_REFINE_HISTORY) {
      this._refineHistory = this._refineHistory.slice(0, MAX_REFINE_HISTORY);
    }

    // 更新游戏状态
    game.state.recalcPower();
    game.save.save();

    // 刷新显示
    this._refreshDisplay();
    this._refreshHistory();

    this._isAnimating = false;
    this._setButtonsEnabled(true);
  }

  _setButtonsEnabled(enabled) {
    const alpha = enabled ? 1 : 0.4;
    [this._refineBtn, this._infoBtn].forEach(btn => {
      if (btn) {
        btn.container.alpha = alpha;
        btn.container.eventMode = enabled ? 'static' : 'none';
      }
    });
  }

  /* ===================== 淬炼动画 ===================== */

  _playRefineAnimation(success, oldLevel, onComplete) {
    const centerX = SCREEN_W / 2;
    const centerY = TOP_BAR_H + 15 + 130;

    // 阶段1: 物品发光变亮
    this._animateGlowUp(centerX, centerY, () => {
      // 阶段2: 火花/粒子旋转
      this._animateSwirlParticles(centerX, centerY, () => {
        if (success) {
          // 成功动画
          this._animateSuccess(centerX, centerY, oldLevel, onComplete);
        } else {
          // 失败动画
          this._animateFailure(centerX, centerY, onComplete);
        }
      });
    });
  }

  _animateGlowUp(cx, cy, onDone) {
    const glow = new Graphics();
    glow.position.set(cx, cy);
    this._animationLayer.addChild(glow);

    const start = performance.now();
    const dur = 600;
    const qData = this._selectedItem ? QUALITY[this._selectedItem.quality] || QUALITY.white : QUALITY.white;

    const animate = () => {
      const t = Math.min((performance.now() - start) / dur, 1);
      const ease = 1 - Math.pow(1 - t, 2);
      const radius = 20 + ease * 60;
      const alpha = 0.1 + ease * 0.4;

      glow.clear();
      glow.beginFill(COLORS.GOLD, alpha);
      glow.drawCircle(0, 0, radius);
      glow.endFill();
      glow.beginFill(qData.glow, alpha * 0.5);
      glow.drawCircle(0, 0, radius * 1.3);
      glow.endFill();

      if (t < 1) {
        requestAnimationFrame(animate);
      } else {
        if (glow.parent) glow.parent.removeChild(glow);
        glow.destroy();
        if (onDone) onDone();
      }
    };
    requestAnimationFrame(animate);
  }

  _animateSwirlParticles(cx, cy, onDone) {
    const particles = [];
    const count = 20;
    const colors = [COLORS.GOLD, 0xff6644, 0xffaa22, 0xff4400, 0xffffff];

    for (let i = 0; i < count; i++) {
      const p = new Graphics();
      const c = colors[Math.floor(Math.random() * colors.length)];
      const size = 2 + Math.random() * 3;
      p.beginFill(c, 1);
      p.drawCircle(0, 0, size);
      p.endFill();
      p.position.set(cx, cy);
      this._animationLayer.addChild(p);
      particles.push({
        gfx: p,
        angle: (Math.PI * 2 / count) * i,
        radius: 10,
        speed: 2 + Math.random() * 3,
      });
    }

    const start = performance.now();
    const dur = 800;

    const animate = () => {
      const t = Math.min((performance.now() - start) / dur, 1);

      particles.forEach(pt => {
        pt.angle += 0.15;
        pt.radius += pt.speed * 0.3;
        pt.gfx.x = cx + Math.cos(pt.angle) * pt.radius;
        pt.gfx.y = cy + Math.sin(pt.angle) * pt.radius;
        pt.gfx.alpha = 1 - t * 0.5;
      });

      if (t < 1) {
        requestAnimationFrame(animate);
      } else {
        particles.forEach(pt => {
          if (pt.gfx.parent) pt.gfx.parent.removeChild(pt.gfx);
          pt.gfx.destroy();
        });
        if (onDone) onDone();
      }
    };
    requestAnimationFrame(animate);
  }

  _animateSuccess(cx, cy, oldLevel, onDone) {
    // 金色闪光
    this._flashScreen(COLORS.GOLD, 0.3, 400);

    // 物品弹跳效果
    const bounceContainer = this._itemIconDisplay;
    const origX = bounceContainer.x;
    const origY = bounceContainer.y;
    const bounceStart = performance.now();
    const bounceDur = 500;

    const bounce = () => {
      const t = Math.min((performance.now() - bounceStart) / bounceDur, 1);
      const bounceEase = 1 - Math.pow(1 - t, 3);
      const overshoot = Math.sin(t * Math.PI * 3) * (1 - t) * 8;
      bounceContainer.y = origY - 20 * bounceEase + overshoot * (1 - t);
      bounceContainer.scale.set(1 + Math.sin(t * Math.PI) * 0.15);
      if (t < 1) {
        requestAnimationFrame(bounce);
      } else {
        bounceContainer.position.set(origX, origY);
        bounceContainer.scale.set(1);
      }
    };
    requestAnimationFrame(bounce);

    // "+N" 大字弹出
    const newLevel = oldLevel + 1;
    const levelText = new Text(`+${newLevel}`, {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 60,
      fill: '#ffc832',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 5,
    });
    levelText.anchor.set(0.5);
    levelText.position.set(cx, cy - 30);
    levelText.alpha = 0;
    levelText.scale.set(0.3);
    this._animationLayer.addChild(levelText);

    const textStart = performance.now();
    const textDur = 600;
    const textAnim = () => {
      const t = Math.min((performance.now() - textStart) / textDur, 1);
      const ease = 1 - Math.pow(1 - t, 2);
      levelText.alpha = ease;
      levelText.scale.set(0.3 + ease * 0.7);
      levelText.y = cy - 30 - ease * 40;
      if (t < 1) {
        requestAnimationFrame(textAnim);
      } else {
        // 保持显示一会后淡出
        const fadeStart = performance.now();
        const fadeDur = 500;
        const fade = () => {
          const ft = Math.min((performance.now() - fadeStart) / fadeDur, 1);
          levelText.alpha = 1 - ft;
          if (ft < 1) {
            requestAnimationFrame(fade);
          } else {
            if (levelText.parent) levelText.parent.removeChild(levelText);
            levelText.destroy();
          }
        };
        setTimeout(() => requestAnimationFrame(fade), 800);
      }
    };
    requestAnimationFrame(textAnim);

    // 爆裂粒子
    this._spawnBurstParticles(cx, cy, COLORS.GOLD, 18);

    // 战力数字跳动
    const powerJump = new Text('+', {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 28,
      fill: '#44ff88',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 3,
    });
    powerJump.anchor.set(0.5);
    powerJump.position.set(cx, cy + 60);
    powerJump.alpha = 0;
    this._animationLayer.addChild(powerJump);

    const pjStart = performance.now();
    const pjAnim = () => {
      const t = Math.min((performance.now() - pjStart) / 800, 1);
      powerJump.alpha = t < 0.3 ? t / 0.3 : 1 - (t - 0.3) / 0.7;
      powerJump.y = cy + 60 - t * 50;
      if (t < 1) {
        requestAnimationFrame(pjAnim);
      } else {
        if (powerJump.parent) powerJump.parent.removeChild(powerJump);
        powerJump.destroy();
      }
    };
    setTimeout(() => requestAnimationFrame(pjAnim), 300);

    const t = setTimeout(() => {
      if (onDone) onDone();
    }, 1600);
    this._timeouts.push(t);
  }

  _animateFailure(cx, cy, onDone) {
    // 红色闪烁
    this._flashScreen(COLORS.RED, 0.25, 300);

    // 物品震动
    const shakeTarget = this._itemIconDisplay;
    const origX = shakeTarget.x;
    const shakeStart = performance.now();
    const shakeDur = 400;
    const intensity = 10;

    const shake = () => {
      const t = Math.min((performance.now() - shakeStart) / shakeDur, 1);
      const decay = 1 - t;
      shakeTarget.x = origX + (Math.random() - 0.5) * 2 * intensity * decay;
      if (t < 1) {
        requestAnimationFrame(shake);
      } else {
        shakeTarget.x = origX;
      }
    };
    requestAnimationFrame(shake);

    // 失败文字
    const failText = new Text('失败', {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 48,
      fill: '#ff4444',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    });
    failText.anchor.set(0.5);
    failText.position.set(cx, cy - 20);
    failText.alpha = 0;
    this._animationLayer.addChild(failText);

    const ftStart = performance.now();
    const ftAnim = () => {
      const t = Math.min((performance.now() - ftStart) / 500, 1);
      failText.alpha = t < 0.3 ? t / 0.3 : 1 - (t - 0.3) / 0.7;
      failText.scale.set(0.8 + t * 0.2);
      if (t < 1) {
        requestAnimationFrame(ftAnim);
      } else {
        if (failText.parent) failText.parent.removeChild(failText);
        failText.destroy();
      }
    };
    requestAnimationFrame(ftAnim);

    // 碎裂粒子（向四周散射）
    this._spawnBurstParticles(cx, cy, COLORS.RED, 12);
    this._spawnGlassParticles(cx, cy);

    const t = setTimeout(() => {
      if (onDone) onDone();
    }, 1200);
    this._timeouts.push(t);
  }

  /* ===================== 粒子效果 ===================== */

  _spawnBurstParticles(cx, cy, color, count) {
    const colors = [color, COLORS.GOLD, 0xff6644, 0xffffff];

    for (let i = 0; i < count; i++) {
      const p = new Graphics();
      const c = colors[Math.floor(Math.random() * colors.length)];
      const size = 2 + Math.random() * 4;
      p.beginFill(c, 1);
      p.drawCircle(0, 0, size);
      p.endFill();
      p.x = cx;
      p.y = cy;
      this._animationLayer.addChild(p);

      const angle = (Math.PI * 2 / count) * i + (Math.random() - 0.5) * 0.5;
      const speed = 3 + Math.random() * 5;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const life = 500 + Math.random() * 400;

      const birthTime = performance.now();
      const animateParticle = () => {
        const elapsed = performance.now() - birthTime;
        const t = Math.min(elapsed / life, 1);
        p.x = cx + vx * t * 60;
        p.y = cy + vy * t * 60 + t * t * 80;
        p.alpha = 1 - t;
        if (t < 1) {
          requestAnimationFrame(animateParticle);
        } else {
          if (p.parent) p.parent.removeChild(p);
          p.destroy();
        }
      };
      requestAnimationFrame(animateParticle);
    }
  }

  _spawnGlassParticles(cx, cy) {
    // 碎裂玻璃效果：小三角形碎片向外散射
    const count = 10;
    for (let i = 0; i < count; i++) {
      const shard = new Graphics();
      const w = 3 + Math.random() * 6;
      const h = 2 + Math.random() * 4;
      shard.beginFill(0x8888cc, 0.7 + Math.random() * 0.3);
      shard.moveTo(0, 0);
      shard.lineTo(w, h * 0.5);
      shard.lineTo(w * 0.3, h);
      shard.closePath();
      shard.endFill();
      shard.x = cx;
      shard.y = cy;
      this._animationLayer.addChild(shard);

      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 4;
      const rotSpeed = (Math.random() - 0.5) * 0.3;
      const life = 600 + Math.random() * 300;
      const birthTime = performance.now();

      const animateShard = () => {
        const elapsed = performance.now() - birthTime;
        const t = Math.min(elapsed / life, 1);
        shard.x = cx + Math.cos(angle) * speed * t * 60;
        shard.y = cy + Math.sin(angle) * speed * t * 60 + t * t * 100;
        shard.rotation += rotSpeed;
        shard.alpha = 1 - t;
        if (t < 1) {
          requestAnimationFrame(animateShard);
        } else {
          if (shard.parent) shard.parent.removeChild(shard);
          shard.destroy();
        }
      };
      requestAnimationFrame(animateShard);
    }
  }

  _flashScreen(color, alpha, duration) {
    const flash = new Graphics();
    flash.beginFill(color, alpha);
    flash.drawRect(0, 0, SCREEN_W, SCREEN_H);
    flash.endFill();
    this._animationLayer.addChild(flash);

    const start = performance.now();
    const animate = () => {
      const t = Math.min((performance.now() - start) / duration, 1);
      flash.alpha = 1 - t;
      if (t < 1) {
        requestAnimationFrame(animate);
      } else {
        if (flash.parent) flash.parent.removeChild(flash);
        flash.destroy();
      }
    };
    requestAnimationFrame(animate);
  }

  /* ===================== 装备选择器 ===================== */

  _showItemSelector() {
    if (this._isAnimating) return;

    const overlay = new Container();

    // 遮罩
    const mask = new Graphics();
    mask.beginFill(0x000000, 0.7);
    mask.drawRect(0, 0, SCREEN_W, SCREEN_H);
    mask.endFill();
    mask.eventMode = 'static';
    overlay.addChild(mask);

    // 面板
    const panelW = SCREEN_W - 60;
    const panelH = 700;
    const px = 30;
    const py = (SCREEN_H - panelH) / 2;

    const { container: panel, content } = createPanel(px, py, panelW, panelH, '选择装备');

    // 关闭按钮
    const closeBtn = new Text('✕', {
      fontFamily: 'Microsoft YaHei, sans-serif',
      fontSize: 28,
      fill: '#888888',
    });
    closeBtn.anchor.set(0.5);
    closeBtn.position.set(panelW - 20, 20);
    closeBtn.eventMode = 'static';
    closeBtn.cursor = 'pointer';
    closeBtn.on('pointerup', () => {
      if (overlay.parent) {
        overlay.parent.removeChild(overlay);
        overlay.destroy({ children: true });
      }
    });
    panel.addChild(closeBtn);

    overlay.addChild(panel);

    // 列出所有装备：背包已包含全部物品（含已穿戴）
    const uniqueItems = game.state.get('inventory') || [];

    if (uniqueItems.length === 0) {
      const empty = new Text('暂无装备', {
        fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 16, fill: '#666666',
      });
      empty.anchor.set(0.5, 0);
      empty.position.set(panelW / 2, 60);
      content.addChild(empty);
    } else {
      const ROW_H = 64;
      const maxVisible = Math.floor((panelH - 80) / (ROW_H + 4));
      const visibleItems = uniqueItems.slice(0, maxVisible);

      visibleItems.forEach((item, idx) => {
        const row = new Container();
        row.eventMode = 'static';
        row.cursor = 'pointer';

        const qData = QUALITY[item.quality] || QUALITY.white;
        const nameColor = `#${qData.color.toString(16).padStart(6, '0')}`;

        const rowBg = new Graphics();
        rowBg.beginFill(COLORS.BG_CARD, 0.7);
        rowBg.lineStyle(1, 0x2a2a4a, 0.4);
        rowBg.drawRoundedRect(0, 0, panelW - 40, ROW_H, 8);
        rowBg.endFill();
        row.addChild(rowBg);

        const icon = createItemIcon(
          { icon: item.icon, quality: item.quality, refineLevel: item.refineLevel },
          44
        );
        icon.position.set(8, (ROW_H - 44) / 2);
        row.addChild(icon);
        mountEquipImage(icon, EQUIP_IMAGE_BY_NAME[item.name], 40, () => !this.container.destroyed);

        const nameText = new Text(
          `${item.name}${item.refineLevel > 0 ? ` +${item.refineLevel}` : ''}`,
          { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 14, fill: nameColor, fontWeight: 'bold' }
        );
        nameText.position.set(62, 8);
        row.addChild(nameText);

        const power = item.power || item.basePower || 0;
        const powerLabel = new Text(
          `战力 ${power}`,
          { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 12, fill: '#ffc832' }
        );
        powerLabel.position.set(62, 30);
        row.addChild(powerLabel);

        const slotLabel = new Text(
          item.equipped ? '已装备' : '背包',
          { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 11, fill: item.equipped ? '#44ff88' : '#666666' }
        );
        slotLabel.position.set(panelW - 100, 24);
        row.addChild(slotLabel);

        row.position.set(20, 8 + idx * (ROW_H + 4));

        row.on('pointerdown', () => { rowBg.tint = 0xaaaaaa; });
        row.on('pointerup', () => {
          rowBg.tint = 0xffffff;
          this._selectItem(item);
          if (overlay.parent) {
            overlay.parent.removeChild(overlay);
            overlay.destroy({ children: true });
          }
        });
        row.on('pointerupoutside', () => { rowBg.tint = 0xffffff; });

        content.addChild(row);
      });
    }

    this.container.addChild(overlay);
  }

  /* ===================== 淬炼信息弹窗 ===================== */

  _showRefineInfo() {
    const overlay = new Container();

    const mask = new Graphics();
    mask.beginFill(0x000000, 0.7);
    mask.drawRect(0, 0, SCREEN_W, SCREEN_H);
    mask.endFill();
    mask.eventMode = 'static';
    overlay.addChild(mask);

    const panelW = SCREEN_W - 60;
    const panelH = 500;
    const px = 30;
    const py = (SCREEN_H - panelH) / 2;

    const { container: panel, content } = createPanel(px, py, panelW, panelH, '淬炼信息');

    const closeBtn = new Text('✕', {
      fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 28, fill: '#888888',
    });
    closeBtn.anchor.set(0.5);
    closeBtn.position.set(panelW - 20, 20);
    closeBtn.eventMode = 'static';
    closeBtn.cursor = 'pointer';
    closeBtn.on('pointerup', () => {
      if (overlay.parent) {
        overlay.parent.removeChild(overlay);
        overlay.destroy({ children: true });
      }
    });
    panel.addChild(closeBtn);
    overlay.addChild(panel);

    // 成功率表
    const titleText = new Text('淬炼成功率表', {
      fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 18, fill: '#ffc832', fontWeight: 'bold',
    });
    titleText.anchor.set(0.5, 0);
    titleText.position.set(panelW / 2, 12);
    content.addChild(titleText);

    const headerRow = new Text(
      '等级    成功率    淬炼石    金币',
      { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 14, fill: '#888888' }
    );
    headerRow.position.set(40, 42);
    content.addChild(headerRow);

    const divider = new Graphics();
    divider.lineStyle(1, 0x333355, 0.5);
    divider.moveTo(40, 62);
    divider.lineTo(panelW - 40, 62);
    content.addChild(divider);

    let cy = 68;
    for (let lvl = 1; lvl <= REFINE.MAX_LEVEL; lvl++) {
      const rate = this._calcSuccessRate(lvl - 1);
      const stone = this._calcStoneCost(lvl - 1);
      const gold = this._calcGoldCost(lvl - 1);
      const rateColor = rate > 70 ? '#44ff88' : rate >= 40 ? '#ffc832' : '#ff4444';

      const row = new Text(
        `+${lvl}        ${rate}%        ${stone}        ${gold}`,
        { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 13, fill: rateColor }
      );
      row.position.set(40, cy);
      content.addChild(row);
      cy += 21;
    }

    cy += 6;
    const noteText = new Text(
      '说明:\n- 失败处理：+7~+9退回+6，+10~+12降1级，+13~+15退回+12\n- +10以上失败+2祝福值，满值下次必成，成功后清零\n- 上限+15',
      { fontFamily: 'Microsoft YaHei, sans-serif', fontSize: 12, fill: '#aaaaaa', lineHeight: 18 }
    );
    noteText.position.set(40, cy);
    content.addChild(noteText);

    this.container.addChild(overlay);
  }

  /* ===================== Toast ===================== */

  _showToast(msg) {
    const toast = createToast(msg, 2000);
    toast.y = SCREEN_H / 2;
    this.container.addChild(toast);
  }
}
