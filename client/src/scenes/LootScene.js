/**
 * 掉落展示场景 - 装备获取的魔法时刻
 * MU Online 风格的装备揭示动画
 * Canvas 750x1334
 */
import { Container, Graphics, Text } from 'pixi.js';
import { game } from '../main.js';
import { COLORS, FONT, SCREEN_W, SCREEN_H, QUALITY, ANIM, SLOT_LABELS, INVENTORY } from '../config/constants.js';
import { EQUIP_SETS, BUILD_TAGS, MATERIALS, formatAffix } from '../config/data.js';
import { EQUIP_IMAGE_BY_NAME } from '../config/assets.js';
import { createTopBar, createButton, createItemIcon, createPanel } from '../display/UIComponents.js';

// ── 常量 ─────────────────────────────────────────────────
const FONT_FAMILY = 'Microsoft YaHei, sans-serif';
const ITEM_CENTER_Y = 380;
const INFO_PANEL_Y = 540;
const MAX_INFO_PANEL_H = 370;
const BUTTON_AREA_Y = SCREEN_H * 0.84;
const AUTO_CLOSE_SECONDS = 10;
const COUNTDOWN_INTERVAL = 1000;

// 品质等级排序（用于比较）
const QUALITY_ORDER = ['white', 'green', 'blue', 'purple', 'orange'];

/**
 * 把装备占位图挂进 createItemIcon 生成的图标容器（异步）
 * 映射缺失 / 加载失败 / 场景已销毁时保留原 emoji，不报错、不留空白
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

// ══════════════════════════════════════════════════════════
// LootScene
// ══════════════════════════════════════════════════════════

export class LootScene {
  constructor(app) {
    this.app = app;
    this.container = new Container();

    // 参数
    this._item = null;
    this._from = 'forge';

    // 状态
    this._isHighQuality = false;
    this._isOrange = false;
    this._actionTaken = false;
    this._countdownValue = AUTO_CLOSE_SECONDS;

    // UI 引用
    this._overlay = null;
    this._lightBeam = null;
    this._itemIconContainer = null;
    this._glowRing = null;
    this._qualityLabel = null;
    this._infoPanel = null;
    this._countdownText = null;

    // 动画与定时器
    this._animFrames = [];
    this._timeouts = [];
    this._countdownTimer = null;
    this._particleContainer = null;
    this._goldenRainContainer = null;
  }

  /* ===================== 生命周期 ===================== */

  async onEnter(params = {}) {
    this._item = params.item || null;
    this._from = params.from || 'forge';

    if (!this._item) {
      this._buildFallback();
      return;
    }

    const qualityKey = this._item.quality || 'white';
    this._isHighQuality = qualityKey === 'purple' || qualityKey === 'orange';
    this._isOrange = qualityKey === 'orange';

    this._buildDarkOverlay();
    this._buildRadialBurst();
    this._buildLightBeam();
    this._buildParticleLayer();
    this._buildItemReveal();
    this._buildQualityLabel();
    this._buildInfoPanel();
    this._buildComparison();
    this._buildActionButtons();
    this._buildCountdown();

    // 启动揭示动画序列
    this._playRevealSequence();
  }

  onExit() {
    this._cleanup();
  }

  /* ===================== 背景效果 ===================== */

  _buildDarkOverlay() {
    const bg = new Graphics();
    bg.beginFill(0x000000, 0.85);
    bg.drawRect(0, 0, SCREEN_W, SCREEN_H);
    bg.endFill();
    bg.eventMode = 'static';
    this.container.addChild(bg);
    this._overlay = bg;
  }

  _buildRadialBurst() {
    const qualityKey = this._item.quality || 'white';
    const qData = QUALITY[qualityKey] || QUALITY.white;
    const burstColor = qData.color;

    const burst = new Graphics();
    burst.beginFill(burstColor, 0.08);
    burst.drawCircle(SCREEN_W / 2, ITEM_CENTER_Y, 400);
    burst.endFill();

    burst.beginFill(burstColor, 0.05);
    burst.drawCircle(SCREEN_W / 2, ITEM_CENTER_Y, 550);
    burst.endFill();

    burst.beginFill(burstColor, 0.03);
    burst.drawCircle(SCREEN_W / 2, ITEM_CENTER_Y, 700);
    burst.endFill();

    this.container.addChild(burst);

    // 脉冲动画
    const baseScale = 1;
    const animId = this._addRafLoop(() => {
      const t = performance.now() * 0.001;
      const s = baseScale + Math.sin(t * 1.5) * 0.06;
      burst.scale.set(s);
      burst.alpha = 0.7 + Math.sin(t * 2) * 0.3;
    });
    this._animFrames.push(animId);
  }

  _buildLightBeam() {
    const qualityKey = this._item.quality || 'white';
    const qData = QUALITY[qualityKey] || QUALITY.white;
    const beamColor = qData.color;

    const beam = new Graphics();
    const beamW = 120;
    const cx = SCREEN_W / 2;

    // 垂直光柱（从顶部到中心）
    beam.beginFill(beamColor, 0.15);
    beam.drawRect(cx - beamW / 2, 0, beamW, ITEM_CENTER_Y);
    beam.endFill();

    // 光柱中心更亮
    beam.beginFill(beamColor, 0.25);
    beam.drawRect(cx - beamW / 4, 0, beamW / 2, ITEM_CENTER_Y);
    beam.endFill();

    // 光柱中心高亮
    beam.beginFill(0xffffff, 0.1);
    beam.drawRect(cx - 8, 0, 16, ITEM_CENTER_Y);
    beam.endFill();

    // 水平扩散光
    beam.beginFill(beamColor, 0.06);
    beam.drawEllipse(cx, ITEM_CENTER_Y, 350, 60);
    beam.endFill();

    this.container.addChild(beam);
    this._lightBeam = beam;

    // 光柱动画 - 向外扩展
    beam.alpha = 0;
    const expandAnim = this._addRafLoop(() => {
      if (beam.alpha < 1) {
        beam.alpha = Math.min(1, beam.alpha + 0.02);
      }
      const t = performance.now() * 0.0008;
      beam.alpha = 0.7 + Math.sin(t * 3) * 0.3;
    });
    this._animFrames.push(expandAnim);
  }

  _buildParticleLayer() {
    this._particleContainer = new Container();
    this.container.addChild(this._particleContainer);

    // 持续粒子效果
    const spawnParticle = () => {
      if (!this._particleContainer || this._actionTaken) return;

      const qualityKey = this._item.quality || 'white';
      const qData = QUALITY[qualityKey] || QUALITY.white;
      const particleColor = qData.color;

      const p = new Graphics();
      const size = 1 + Math.random() * 3;
      p.beginFill(Math.random() < 0.3 ? 0xffffff : particleColor, 0.8);
      p.drawCircle(0, 0, size);
      p.endFill();

      const startX = SCREEN_W / 2 + (Math.random() - 0.5) * 200;
      const startY = ITEM_CENTER_Y + (Math.random() - 0.5) * 100;
      p.x = startX;
      p.y = startY;

      this._particleContainer.addChild(p);

      const vx = (Math.random() - 0.5) * 2;
      const vy = -1 - Math.random() * 2;
      const life = 800 + Math.random() * 600;
      const birthTime = performance.now();

      const animId = this._addRafLoop(() => {
        const elapsed = performance.now() - birthTime;
        const t = Math.min(elapsed / life, 1);
        p.x = startX + vx * t * 60;
        p.y = startY + vy * t * 60;
        p.alpha = 1 - t;
        if (t >= 1) {
          if (p.parent) p.parent.removeChild(p);
          p.destroy();
          return true; // 标记移除此动画
        }
        return false;
      });
      this._animFrames.push(animId);

      const nextDelay = this._isOrange ? 60 : this._isHighQuality ? 100 : 180;
      const t = setTimeout(spawnParticle, nextDelay);
      this._timeouts.push(t);
    };

    const t = setTimeout(spawnParticle, 300);
    this._timeouts.push(t);

    // 高品质：金色雨效果
    if (this._isOrange) {
      this._buildGoldenRain();
    }
  }

  _buildGoldenRain() {
    this._goldenRainContainer = new Container();
    this.container.addChild(this._goldenRainContainer);

    const spawnDrop = () => {
      if (!this._goldenRainContainer || this._actionTaken) return;

      const drop = new Graphics();
      const isGold = Math.random() < 0.4;
      drop.beginFill(isGold ? COLORS.GOLD : 0xffffff, 0.5 + Math.random() * 0.3);
      const w = 1 + Math.random() * 2;
      const h = 6 + Math.random() * 10;
      drop.drawRect(-w / 2, -h / 2, w, h);
      drop.endFill();

      drop.x = Math.random() * SCREEN_W;
      drop.y = -20;
      drop.rotation = 0.1 + Math.random() * 0.2;

      this._goldenRainContainer.addChild(drop);

      const speed = 3 + Math.random() * 4;
      const wobble = (Math.random() - 0.5) * 0.5;
      const birthTime = performance.now();

      const animId = this._addRafLoop(() => {
        drop.y += speed;
        drop.x += wobble;
        drop.alpha *= 0.998;
        if (drop.y > SCREEN_H + 20 || drop.alpha < 0.05) {
          if (drop.parent) drop.parent.removeChild(drop);
          drop.destroy();
          return true;
        }
        return false;
      });
      this._animFrames.push(animId);

      const t = setTimeout(spawnDrop, 20 + Math.random() * 40);
      this._timeouts.push(t);
    };

    const t = setTimeout(spawnDrop, 500);
    this._timeouts.push(t);
  }

  /* ===================== 物品揭示动画 ===================== */

  _buildItemReveal() {
    const iconSize = 96;
    const icon = createItemIcon(this._item, iconSize);
    // Container 没有 anchor 属性，用偏移居中
    icon.x = -iconSize / 2;
    icon.y = -iconSize / 2;

    const iconContainer = new Container();
    iconContainer.position.set(SCREEN_W / 2, ITEM_CENTER_Y);
    iconContainer.addChild(icon);
    mountEquipImage(icon, EQUIP_IMAGE_BY_NAME[this._item.name], iconSize - 4, () => !this._destroyed);

    // 初始状态：不可见 + 缩放为0
    iconContainer.alpha = 0;
    iconContainer.scale.set(0);

    this.container.addChild(iconContainer);
    this._itemIconContainer = iconContainer;

    // 品质光环环
    const qualityKey = this._item.quality || 'white';
    const qData = QUALITY[qualityKey] || QUALITY.white;

    const glowRing = new Graphics();
    const ringRadius = iconSize * 0.75;
    glowRing.lineStyle(3, qData.color, 0.6);
    glowRing.drawCircle(0, 0, ringRadius);
    glowRing.lineStyle(1, qData.color, 0.3);
    glowRing.drawCircle(0, 0, ringRadius + 10);
    glowRing.alpha = 0;

    iconContainer.addChild(glowRing);
    this._glowRing = glowRing;
  }

  _buildQualityLabel() {
    const qualityKey = this._item.quality || 'white';
    const qData = QUALITY[qualityKey] || QUALITY.white;

    const label = new Text(qData.label, {
      fontFamily: FONT_FAMILY,
      fontSize: 22,
      fill: '#' + qData.color.toString(16).padStart(6, '0'),
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 3,
    });
    label.anchor.set(0.5);
    label.position.set(SCREEN_W / 2, ITEM_CENTER_Y + 70);
    label.alpha = 0;

    this.container.addChild(label);
    this._qualityLabel = label;
  }

  /* ===================== 物品信息面板 ===================== */

  _buildInfoPanel() {
    const panelW = SCREEN_W - 60;
    const px = 30;
    const py = INFO_PANEL_Y;

    const item = this._item;
    const qualityKey = item.quality || 'white';
    const qData = QUALITY[qualityKey] || QUALITY.white;
    const qColor = '#' + qData.color.toString(16).padStart(6, '0');
    const affixes = item.affixes || [];
    const set = item.setName ? EQUIP_SETS[item.setName] : null;
    const tierCount = set && set.bonus ? Object.keys(set.bonus).length : 0;
    const tags = this._getItemBuildTags(item);

    // 按内容预估面板高度：名称 36 + 品质/部位/淬炼 28 + 战力 32 + 词条 + 套装 + 流派
    let panelH = 10 + 36 + 28 + 32 + 12;
    if (affixes.length > 0) panelH += 22 + affixes.length * 20;
    if (set) panelH += 6 + 24 + tierCount * 20;
    if (tags.length > 0) panelH += 26;
    panelH = Math.min(panelH, MAX_INFO_PANEL_H);
    this._infoPanelH = panelH;

    const panel = createPanel(px, py, panelW, panelH, '物品详情');
    panel.container.alpha = 0;
    this.container.addChild(panel.container);
    this._infoPanel = panel;

    const content = panel.content;
    let lineY = 10;
    const lineH = 28;
    const indent = 15;

    // 物品名称（大字，品质色）
    const nameText = new Text(item.name, {
      fontFamily: FONT_FAMILY,
      fontSize: 26,
      fill: qColor,
      fontWeight: 'bold',
    });
    nameText.position.set(indent, lineY);
    content.addChild(nameText);
    lineY += 36;

    // 品质 / 部位 / 淬炼等级
    const slotLabel = SLOT_LABELS[item.slot] || item.slot || '—';
    const metaText = new Text(
      `品质: ${qData.label}  部位: ${slotLabel}  淬炼: +${item.refineLevel || 0}`,
      {
        fontFamily: FONT_FAMILY,
        fontSize: 16,
        fill: '#aaaaaa',
      }
    );
    metaText.position.set(indent, lineY);
    content.addChild(metaText);
    lineY += lineH;

    // 战力 + 基础战力
    const power = item.power || item.basePower || 0;
    const basePower = item.basePower != null ? item.basePower : power;
    const powerText = new Text(`战力 ${power}（基础 ${basePower}）`, {
      fontFamily: FONT_FAMILY,
      fontSize: 20,
      fill: '#ffc832',
      fontWeight: 'bold',
    });
    powerText.position.set(indent, lineY);
    content.addChild(powerText);
    lineY += lineH + 4;

    // 词缀列表（原样展示 affixes）
    if (affixes.length > 0) {
      const affixTitle = new Text('词缀:', {
        fontFamily: FONT_FAMILY,
        fontSize: 14,
        fill: '#888888',
      });
      affixTitle.position.set(indent, lineY);
      content.addChild(affixTitle);
      lineY += 22;

      affixes.forEach((affix) => {
        const affixText = new Text(`  ${formatAffix(affix)}`, {
          fontFamily: FONT_FAMILY,
          fontSize: 14,
          fill: '#44ff88',
        });
        affixText.position.set(indent, lineY);
        content.addChild(affixText);
        lineY += 20;
      });
    }

    // 套装信息（档位效果取 desc；已激活档位以 getStats().activeSets 为准）
    if (set) {
      lineY += 6;
      const activeTiers = new Set(
        (game.state.getStats().activeSets || [])
          .filter(a => a.name === item.setName)
          .map(a => a.required)
      );
      const equippedCount = this._getSetEquippedCount(item.setName);
      const totalInSet = this._getSetTotalCount(item.setName);

      const setInfoText = new Text(
        `套装: ${set.name}（已穿戴 ${equippedCount}/${totalInSet}）`,
        {
          fontFamily: FONT_FAMILY,
          fontSize: 15,
          fill: '#aa88ff',
          fontWeight: 'bold',
        }
      );
      setInfoText.position.set(indent, lineY);
      content.addChild(setInfoText);
      lineY += 24;

      // 套装档位效果
      Object.entries(set.bonus).forEach(([required, tier]) => {
        const req = parseInt(required, 10);
        const isActive = activeTiers.has(req);
        const prefix = isActive ? '[已激活]' : '[未激活]';
        const color = isActive ? '#44ff88' : '#666666';

        const bonusText = new Text(
          `  ${prefix} ${req}件: ${tier.desc}`,
          {
            fontFamily: FONT_FAMILY,
            fontSize: 13,
            fill: color,
          }
        );
        bonusText.position.set(indent, lineY);
        content.addChild(bonusText);
        lineY += 20;
      });
    }

    // 命中的流派标签
    if (tags.length > 0) {
      const tagText = new Text(
        `流派: ${tags.map(t => `${t.icon}${t.name}${t.active ? '（已激活）' : ''}`).join(' ')}`,
        {
          fontFamily: FONT_FAMILY,
          fontSize: 13,
          fill: '#44ffff',
          wordWrap: true,
          breakWords: true,
          wordWrapWidth: panelW - 30,
        }
      );
      tagText.position.set(indent, lineY);
      content.addChild(tagText);
      lineY += tagText.height + 6;
    }
  }

  _buildComparison() {
    if (!this._item.slot) return;

    const equipped = this._getEquippedInSlot(this._item.slot);
    if (!equipped) return;

    const panelW = SCREEN_W - 60;
    const px = 30;
    const py = INFO_PANEL_Y + (this._infoPanelH || 320) + 10;

    const compPanel = createPanel(px, py, panelW, 90, '装备对比');
    compPanel.container.alpha = 0;
    this.container.addChild(compPanel.container);
    this._compPanel = compPanel;

    const content = compPanel.content;
    const indent = 15;

    // 当前装备信息
    const currentText = new Text(
      `当前装备: ${equipped.name}  战力 ${equipped.power || equipped.basePower || 0}`,
      {
        fontFamily: FONT_FAMILY,
        fontSize: 15,
        fill: '#cccccc',
      }
    );
    currentText.position.set(indent, 10);
    content.addChild(currentText);

    // 战力差值
    const newPower = this._item.power || this._item.basePower || 0;
    const oldPower = equipped.power || equipped.basePower || 0;
    const diff = newPower - oldPower;

    const diffColor = diff > 0 ? '#44ff88' : diff < 0 ? '#ff4444' : '#cccccc';
    const diffPrefix = diff > 0 ? '+' : '';
    const diffText = new Text(`战力变化: ${diffPrefix}${diff}`, {
      fontFamily: FONT_FAMILY,
      fontSize: 18,
      fill: diffColor,
      fontWeight: 'bold',
    });
    diffText.position.set(indent, 40);
    content.addChild(diffText);
  }

  /* ===================== 操作按钮 ===================== */

  _buildActionButtons() {
    const btnW = 210;
    const btnH = 56;
    const gap = 15;
    const totalW = btnW * 3 + gap * 2;
    const startX = (SCREEN_W - totalW) / 2;
    const btnY = BUTTON_AREA_Y;

    // 收入背包
    const keepBtn = createButton('🎒 收入背包', btnW, btnH, {
      bg: 0x2a2a10,
      border: COLORS.GOLD,
      textColor: '#ffc832',
      fontSize: 17,
    });
    keepBtn.container.position.set(startX, btnY);
    keepBtn.container.alpha = 0;
    keepBtn.onClick(() => this._onKeep());
    this.container.addChild(keepBtn.container);
    this._keepBtn = keepBtn;

    // 立即装备
    const equipBtn = createButton('⚔️ 立即装备', btnW, btnH, {
      bg: 0x1a2a1a,
      border: COLORS.GREEN,
      textColor: '#44ff88',
      fontSize: 17,
    });
    equipBtn.container.position.set(startX + btnW + gap, btnY);
    equipBtn.container.alpha = 0;
    equipBtn.onClick(() => this._onEquip());
    this.container.addChild(equipBtn.container);
    this._equipBtn = equipBtn;

    // 分解
    const decomposeBtn = createButton('♻️ 分解', btnW, btnH, {
      bg: 0x1a1a1a,
      border: COLORS.GRAY,
      textColor: '#888888',
      fontSize: 15,
    });
    decomposeBtn.container.position.set(startX + (btnW + gap) * 2, btnY);
    decomposeBtn.container.alpha = 0;
    decomposeBtn.onClick(() => this._onDecompose());
    this.container.addChild(decomposeBtn.container);
    this._decomposeBtn = decomposeBtn;
  }

  /* ===================== 自动关闭倒计时 ===================== */

  _buildCountdown() {
    const text = new Text(`自动收入 (${AUTO_CLOSE_SECONDS}s)`, {
      fontFamily: FONT_FAMILY,
      fontSize: 14,
      fill: '#666666',
    });
    text.anchor.set(0.5);
    text.position.set(SCREEN_W / 2, BUTTON_AREA_Y + 70);
    text.alpha = 0;
    this.container.addChild(text);
    this._countdownText = text;
  }

  _startCountdown() {
    this._countdownValue = AUTO_CLOSE_SECONDS;
    this._updateCountdownText();

    this._countdownTimer = setInterval(() => {
      if (this._actionTaken) {
        this._stopCountdown();
        return;
      }

      this._countdownValue--;
      this._updateCountdownText();

      if (this._countdownValue <= 0) {
        this._stopCountdown();
        this._onKeep();
      }
    }, COUNTDOWN_INTERVAL);
  }

  _stopCountdown() {
    if (this._countdownTimer) {
      clearInterval(this._countdownTimer);
      this._countdownTimer = null;
    }
  }

  _updateCountdownText() {
    if (this._countdownText) {
      this._countdownText.text = `自动收入 (${this._countdownValue}s)`;
    }
  }

  /* ===================== 揭示动画序列 ===================== */

  _playRevealSequence() {
    const qualityKey = this._item.quality || 'white';
    const isHigh = this._isHighQuality;
    const isOrange = this._isOrange;

    // 阶段1: 白色闪光（高品质）
    if (isHigh) {
      this._flashScreen(0xffffff, isOrange ? 0.9 : 0.6, isOrange ? 400 : 250);
    }

    // 阶段2: 物品图标弹入 (延迟 300ms)
    const t1 = setTimeout(() => {
      this._animateItemBounceIn();
    }, 300);
    this._timeouts.push(t1);

    // 阶段3: 品质标签出现 (延迟 1100ms)
    const t2 = setTimeout(() => {
      this._animateQualityLabel();
    }, 1100);
    this._timeouts.push(t2);

    // 阶段4: 信息面板出现 (延迟 1400ms)
    const t3 = setTimeout(() => {
      this._animateInfoPanel();
    }, 1400);
    this._timeouts.push(t3);

    // 阶段5: 对比面板出现 (延迟 1700ms)
    const t4 = setTimeout(() => {
      if (this._compPanel) {
        this._animateFadeIn(this._compPanel.container, 300);
      }
    }, 1700);
    this._timeouts.push(t4);

    // 阶段6: 按钮出现 (延迟 2000ms)
    const t5 = setTimeout(() => {
      this._animateButtonsIn();
    }, 2000);
    this._timeouts.push(t5);

    // 阶段7: 开始倒计时 (延迟 2500ms)
    const t6 = setTimeout(() => {
      this._animateFadeIn(this._countdownText, 300);
      this._startCountdown();
    }, 2500);
    this._timeouts.push(t6);

    // 高品质额外特效
    if (isHigh) {
      const t7 = setTimeout(() => {
        this._spawnBurstParticles(SCREEN_W / 2, ITEM_CENTER_Y, isOrange ? 40 : 24);
      }, 600);
      this._timeouts.push(t7);
    }

    // 橙色额外震屏
    if (isOrange) {
      const t8 = setTimeout(() => {
        this._shakeScreen(12, 500);
      }, 300);
      this._timeouts.push(t8);
    }
  }

  _animateItemBounceIn() {
    const container = this._itemIconContainer;
    if (!container) return;

    const duration = 800;
    const startTime = performance.now();

    const animate = () => {
      const elapsed = performance.now() - startTime;
      const t = Math.min(elapsed / duration, 1);

      // 弹性曲线: 0 -> 1.3 -> 1.0
      let scale;
      if (t < 0.6) {
        // 0 到 1.3 (ease-out)
        const p = t / 0.6;
        const ease = 1 - Math.pow(1 - p, 3);
        scale = ease * 1.3;
      } else {
        // 1.3 到 1.0 (弹性回弹)
        const p = (t - 0.6) / 0.4;
        const bounce = 1 + Math.sin(p * Math.PI * 2) * 0.08 * (1 - p);
        scale = 1.3 - 0.3 * p;
        scale *= bounce;
      }

      container.scale.set(Math.max(0, scale));
      container.alpha = Math.min(1, t * 2);

      // 光环脉冲
      if (this._glowRing && t > 0.5) {
        const glowT = (t - 0.5) / 0.5;
        this._glowRing.alpha = glowT * 0.8;
        const pulseScale = 1 + Math.sin(glowT * Math.PI * 3) * 0.05;
        this._glowRing.scale.set(pulseScale);
      }

      if (t < 1) {
        requestAnimationFrame(animate);
      }
    };
    requestAnimationFrame(animate);

    // 光环持续脉冲动画
    const glowAnim = this._addRafLoop(() => {
      if (!this._glowRing) return true;
      const t = performance.now() * 0.003;
      const pulse = 1 + Math.sin(t) * 0.06;
      this._glowRing.scale.set(pulse);
      this._glowRing.alpha = 0.5 + Math.sin(t * 1.5) * 0.3;
      return false;
    });
    this._animFrames.push(glowAnim);
  }

  _animateQualityLabel() {
    if (!this._qualityLabel) return;
    this._animateFadeIn(this._qualityLabel, 400);

    // 标签弹入缩放
    this._qualityLabel.scale.set(0.5);
    const duration = 400;
    const startTime = performance.now();

    const animate = () => {
      const elapsed = performance.now() - startTime;
      const t = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      this._qualityLabel.scale.set(0.5 + ease * 0.5);
      if (t < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }

  _animateInfoPanel() {
    if (!this._infoPanel) return;
    this._animateFadeIn(this._infoPanel.container, 400);
  }

  _animateButtonsIn() {
    const buttons = [this._keepBtn, this._equipBtn, this._decomposeBtn];
    buttons.forEach((btn, i) => {
      if (!btn) return;
      const delay = i * 100;
      const t = setTimeout(() => {
        this._animateFadeIn(btn.container, 300);
      }, delay);
      this._timeouts.push(t);
    });
  }

  /* ===================== 操作处理 ===================== */

  _onKeep() {
    if (this._actionTaken) return;
    this._actionTaken = true;
    this._stopCountdown();

    const r = game.state.addToInventory(this._item);
    game.audio?.play('sfx_reward_claim');
    game.save.save();

    if (r && r.added === false) {
      this._showToast(`背包已满，已自动分解: ${this._formatRewards(r.decomposed)}`);
    } else {
      this._showToast('已收入背包');
    }
    this._navigateBack();
  }

  _onEquip() {
    if (this._actionTaken) return;

    // 背包满时直接穿戴会让背包超过上限（服务端会拒绝存档）
    const inv = game.state.get('inventory') || [];
    const exists = inv.some(e => e.id === this._item.id);
    if (!exists && inv.length >= INVENTORY.MAX) {
      this._showToast(`背包已满（${inv.length}/${INVENTORY.MAX}），请先分解装备`);
      return;
    }

    this._actionTaken = true;
    this._stopCountdown();

    const ok = game.state.equipItem(this._item);
    if (ok) game.audio?.play('sfx_equip');
    game.save.save();
    this._showToast(ok ? '装备成功' : '无法装备该物品');
    this._navigateBack();
  }

  _onDecompose() {
    if (this._actionTaken) return;
    this._actionTaken = true;
    this._stopCountdown();

    // 数值只走 GameState（data.js DECOMPOSE_TABLE）
    const rewards = game.state.decomposeRewards(this._item);
    Object.entries(rewards).forEach(([k, v]) => game.state.addMaterial(k, v));
    game.audio?.play('sfx_reward_claim');
    game.save.save();

    this._showToast(`分解获得: ${this._formatRewards(rewards)}`);
    this._navigateBack();
  }

  _navigateBack() {
    const t = setTimeout(() => {
      // 根据来源场景返回
      const fromScene = this._from === 'boss' || this._from === 'dungeon' ? 'main' : (this._from || 'main');
      game.scene.goto(fromScene);
    }, 800);
    this._timeouts.push(t);
  }

  /* ===================== 工具方法 ===================== */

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

  _getEquippedInSlot(slot) {
    const equipment = game.state.get('equipment') || [];
    return equipment.find((e) => e.slot === slot && e.equipped) || null;
  }

  _getSetEquippedCount(setName) {
    const equipment = game.state.get('equipment') || [];
    return equipment.filter((e) => e.setName === setName && e.equipped).length;
  }

  _getSetTotalCount(setName) {
    const set = EQUIP_SETS[setName];
    if (!set || !set.bonus) return 0;
    return Math.max(...Object.keys(set.bonus).map(Number));
  }

  _animateFadeIn(obj, duration = 300) {
    if (!obj) return;
    obj.alpha = 0;
    const startTime = performance.now();

    const animate = () => {
      const elapsed = performance.now() - startTime;
      const t = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      obj.alpha = ease;
      if (t < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }

  _flashScreen(color, alpha, duration) {
    const flash = new Graphics();
    flash.beginFill(color, alpha);
    flash.drawRect(0, 0, SCREEN_W, SCREEN_H);
    flash.endFill();
    this.container.addChild(flash);

    const startTime = performance.now();
    const animId = this._addRafLoop(() => {
      const t = Math.min((performance.now() - startTime) / duration, 1);
      flash.alpha = 1 - t;
      if (t >= 1) {
        if (flash.parent) flash.parent.removeChild(flash);
        flash.destroy();
        return true;
      }
      return false;
    });
    this._animFrames.push(animId);
  }

  _shakeScreen(intensity, duration) {
    const stage = this.container;
    const origX = stage.x;
    const origY = stage.y;
    const startTime = performance.now();

    const animId = this._addRafLoop(() => {
      const elapsed = performance.now() - startTime;
      const t = Math.min(elapsed / duration, 1);
      const decay = 1 - t;
      const shakeX = (Math.random() - 0.5) * 2 * intensity * decay;
      const shakeY = (Math.random() - 0.5) * 2 * intensity * decay;
      stage.position.set(origX + shakeX, origY + shakeY);
      if (t >= 1) {
        stage.position.set(origX, origY);
        return true;
      }
      return false;
    });
    this._animFrames.push(animId);
  }

  _spawnBurstParticles(cx, cy, count = 20) {
    const qualityKey = this._item.quality || 'white';
    const qData = QUALITY[qualityKey] || QUALITY.white;
    const colors = [qData.color, 0xffffff, COLORS.GOLD, qData.glow];

    for (let i = 0; i < count; i++) {
      const p = new Graphics();
      const c = colors[Math.floor(Math.random() * colors.length)];
      const size = 2 + Math.random() * 5;
      p.beginFill(c, 1);
      p.drawCircle(0, 0, size);
      p.endFill();
      p.x = cx;
      p.y = cy;

      this.container.addChild(p);

      const angle = (Math.PI * 2 / count) * i + (Math.random() - 0.5) * 0.5;
      const speed = 3 + Math.random() * 6;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const life = 600 + Math.random() * 500;
      const birthTime = performance.now();

      const animId = this._addRafLoop(() => {
        const elapsed = performance.now() - birthTime;
        const t = Math.min(elapsed / life, 1);
        p.x = cx + vx * t * 60;
        p.y = cy + vy * t * 60 + t * t * 80;
        p.alpha = 1 - t;
        const s = 1 - t * 0.5;
        p.scale.set(s);
        if (t >= 1) {
          if (p.parent) p.parent.removeChild(p);
          p.destroy();
          return true;
        }
        return false;
      });
      this._animFrames.push(animId);
    }
  }

  _showToast(msg) {
    const PAD_X = 40;
    const PAD_Y = 16;

    const text = new Text(msg, {
      fontFamily: FONT_FAMILY,
      fontSize: 18,
      fill: '#ffffff',
      align: 'center',
    });
    text.anchor.set(0.5);

    const bgW = text.width + PAD_X * 2;
    const bgH = text.height + PAD_Y * 2;

    const bg = new Graphics();
    bg.beginFill(0x000000, 0.85);
    bg.lineStyle(1, COLORS.GOLD, 0.4);
    bg.drawRoundedRect(-bgW / 2, -bgH / 2, bgW, bgH, 12);
    bg.endFill();

    const toast = new Container();
    toast.addChild(bg);
    toast.addChild(text);
    toast.position.set(SCREEN_W / 2, SCREEN_H / 2 - 100);
    toast.alpha = 0;

    this.container.addChild(toast);

    // 淡入
    this._animateFadeIn(toast, 200);

    // 淡出并销毁
    const t = setTimeout(() => {
      const fadeOut = () => {
        toast.alpha -= 0.05;
        if (toast.alpha > 0) {
          requestAnimationFrame(fadeOut);
        } else {
          if (toast.parent) toast.parent.removeChild(toast);
          toast.destroy({ children: true });
        }
      };
      fadeOut();
    }, 1500);
    this._timeouts.push(t);
  }

  /** 添加 requestAnimationFrame 循环，返回 ID 用于清理 */
  _addRafLoop(callback) {
    const loop = () => {
      if (this._destroyed) return;
      const shouldRemove = callback();
      if (!shouldRemove) {
        const id = requestAnimationFrame(loop);
        loop._rafId = id;
      }
    };
    const id = requestAnimationFrame(loop);
    loop._rafId = id;
    return loop;
  }

  /* ===================== 兜底 ===================== */

  _buildFallback() {
    const bg = new Graphics();
    bg.beginFill(0x000000, 0.9);
    bg.drawRect(0, 0, SCREEN_W, SCREEN_H);
    bg.endFill();
    this.container.addChild(bg);

    const text = new Text('无掉落物品', {
      fontFamily: FONT_FAMILY,
      fontSize: 24,
      fill: '#888888',
    });
    text.anchor.set(0.5);
    text.position.set(SCREEN_W / 2, SCREEN_H / 2 - 50);
    this.container.addChild(text);

    const btn = createButton('返回', 200, 56, {
      bg: COLORS.BG_CARD,
      border: COLORS.GOLD,
      textColor: '#ffc832',
    });
    btn.container.position.set(SCREEN_W / 2 - 100, SCREEN_H / 2 + 30);
    btn.onClick(() => game.scene.back());
    this.container.addChild(btn.container);
  }

  /* ===================== 清理 ===================== */

  _cleanup() {
    this._destroyed = true;
    this._actionTaken = true;

    // 清除倒计时
    this._stopCountdown();

    // 清除所有 timeout
    this._timeouts.forEach(clearTimeout);
    this._timeouts = [];

    // 清除所有 RAF 动画
    this._animFrames.forEach((loop) => {
      if (loop && loop._rafId) {
        cancelAnimationFrame(loop._rafId);
      }
    });
    this._animFrames = [];

    // 清除子容器引用
    this._particleContainer = null;
    this._goldenRainContainer = null;
    this._glowRing = null;
    this._itemIconContainer = null;
    this._qualityLabel = null;
    this._infoPanel = null;
    this._compPanel = null;
    this._countdownText = null;
    this._keepBtn = null;
    this._equipBtn = null;
    this._decomposeBtn = null;

    // 销毁所有子元素
    while (this.container.children.length > 0) {
      const child = this.container.children[this.container.children.length - 1];
      this.container.removeChild(child);
      child.destroy({ children: true });
    }
  }
}
