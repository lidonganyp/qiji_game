/**
 * 可复用 PixiJS UI 组件 - 暗色+金色主题
 * 适用于竖屏手游 (750x1334) 风格
 */
import { Container, Graphics, Text, TextStyle, Sprite, Texture, Rectangle, Circle } from 'pixi.js';
import { COLORS, QUALITY, ANIM, SCREEN_W, SCREEN_H } from '../config/constants.js';
import { assetLoader } from '../core/AssetLoader.js';
import { EQUIP_QUALITY_IMAGES, SKILL_IMAGES, CHARACTER_IMAGES } from '../config/assets.js';

// ── 主题常量 ──────────────────────────────────────────────

const THEME = {
  BG_DARK: COLORS.BG_DARK,
  BG_CARD: COLORS.BG_CARD,
  BG_PANEL: COLORS.BG_PANEL,
  GOLD: COLORS.GOLD,
  GOLD_DIM: COLORS.GOLD_DIM,
  WHITE: COLORS.WHITE,
  GRAY: COLORS.GRAY,
  BORDER_ALPHA: 0.6,
  PANEL_ALPHA: 0.85,
  RADIUS_SM: 8,
  RADIUS_MD: 12,
  RADIUS_LG: 16,
};

const FONT_FAMILY = 'Microsoft YaHei, sans-serif';

// ── 工具函数 ──────────────────────────────────────────────

/** 创建 TextStyle 的快捷方式 */
function makeStyle(overrides) {
  return new TextStyle({
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    fill: '#ffffff',
    ...overrides,
  });
}

/** 简易补间：在 ticker 上驱动属性 */
function tweenProp(obj, prop, from, to, duration, onUpdate) {
  const start = performance.now();
  obj[prop] = from;
  const tick = () => {
    const elapsed = performance.now() - start;
    const t = Math.min(elapsed / duration, 1);
    // ease-out cubic
    const ease = 1 - Math.pow(1 - t, 3);
    obj[prop] = from + (to - from) * ease;
    if (onUpdate) onUpdate(obj[prop]);
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// ══════════════════════════════════════════════════════════
// 1. createButton
// ══════════════════════════════════════════════════════════

/**
 * 创建可点击按钮
 * @param {string} text - 按钮文字
 * @param {number} width - 宽度
 * @param {number} height - 高度
 * @param {object} [style] - 可选样式覆盖 { bg, border, textColor, fontSize, radius }
 * @returns {{ container: Container, onClick: Function }}
 */
export function createButton(text, width = 200, height = 60, style = {}) {
  const container = new Container();
  container.eventMode = 'static';
  container.cursor = 'pointer';

  const bg = style.bg ?? THEME.BG_CARD;
  const border = style.border ?? THEME.GOLD;
  const textColor = style.textColor ?? '#ffffff';
  const fontSize = style.fontSize ?? 20;
  const radius = style.radius ?? THEME.RADIUS_MD;

  // 背景
  const bgGfx = new Graphics();
  bgGfx.beginFill(bg, 0.9);
  bgGfx.lineStyle(2, border, THEME.BORDER_ALPHA);
  bgGfx.drawRoundedRect(0, 0, width, height, radius);
  bgGfx.endFill();

  // 顶部高光线（模拟渐变光泽）
  const highlight = new Graphics();
  highlight.beginFill(0xffffff, 0.06);
  highlight.drawRoundedRect(2, 2, width - 4, height * 0.45, radius);
  highlight.endFill();

  // 文字
  const label = new Text(text, makeStyle({
    fontSize,
    fill: textColor,
    fontWeight: 'bold',
    align: 'center',
  }));
  label.anchor.set(0.5);
  label.position.set(width / 2, height / 2);

  container.addChild(bgGfx, highlight, label);

  // ── 交互动画 ──
  let _callback = null;

  container.on('pointerdown', () => {
    container.scale.set(0.93);
  });

  container.on('pointerup', () => {
    container.scale.set(1.0);
    if (_callback) _callback();
  });

  container.on('pointerupoutside', () => {
    container.scale.set(1.0);
  });

  container.on('pointerover', () => {
    tweenProp({ s: container.scale.x }, 's', container.scale.x, 1.05, ANIM.FAST, (v) => {
      container.scale.set(v);
    });
  });

  container.on('pointerout', () => {
    tweenProp({ s: container.scale.x }, 's', container.scale.x, 1.0, ANIM.FAST, (v) => {
      container.scale.set(v);
    });
  });

  return {
    container,
    onClick: (fn) => { _callback = fn; },
  };
}

// ══════════════════════════════════════════════════════════
// 2. createPanel
// ══════════════════════════════════════════════════════════

/**
 * 创建面板容器
 * @param {number} x
 * @param {number} y
 * @param {number} width
 * @param {number} height
 * @param {string} [title] - 标题栏文字
 * @returns {{ container: Container, content: Container, setTitle: Function }}
 */
export function createPanel(x, y, width, height, title) {
  const container = new Container();
  container.position.set(x, y);

  const TITLE_BAR_H = 40;
  const hasTitle = !!title;

  // 背景
  const bg = new Graphics();
  bg.beginFill(THEME.BG_DARK, THEME.PANEL_ALPHA);
  bg.lineStyle(2, THEME.GOLD, THEME.BORDER_ALPHA);
  bg.drawRoundedRect(0, 0, width, height, THEME.RADIUS_LG);
  bg.endFill();
  container.addChild(bg);

  // 标题栏
  let titleText = null;
  if (hasTitle) {
    const bar = new Graphics();
    bar.beginFill(THEME.BG_PANEL, 0.9);
    bar.lineStyle(1, THEME.GOLD, 0.3);
    bar.drawRoundedRect(0, 0, width, TITLE_BAR_H, THEME.RADIUS_LG);
    bar.endFill();
    // 覆盖底部圆角
    bar.beginFill(THEME.BG_PANEL, 0.9);
    bar.drawRect(0, TITLE_BAR_H * 0.5, width, TITLE_BAR_H * 0.5);
    bar.endFill();
    container.addChild(bar);

    // 标题文字
    titleText = new Text(title, makeStyle({
      fontSize: 18,
      fill: '#ffc832',
      fontWeight: 'bold',
    }));
    titleText.anchor.set(0.5, 0.5);
    titleText.position.set(width / 2, TITLE_BAR_H / 2);
    container.addChild(titleText);

    // 分割线
    const divider = new Graphics();
    divider.lineStyle(1, THEME.GOLD, 0.2);
    divider.moveTo(10, TITLE_BAR_H);
    divider.lineTo(width - 10, TITLE_BAR_H);
    container.addChild(divider);
  }

  // 内容区域
  const content = new Container();
  content.position.set(0, hasTitle ? TITLE_BAR_H + 8 : 10);
  container.addChild(content);

  function setTitle(newTitle) {
    if (titleText) {
      titleText.text = newTitle;
    }
  }

  return { container, content, setTitle };
}

// ══════════════════════════════════════════════════════════
// 3. createProgressBar
// ══════════════════════════════════════════════════════════

/**
 * 创建进度条（HP / EXP）
 * @param {number} width
 * @param {number} height
 * @param {number} value - 当前值
 * @param {number} max - 最大值
 * @param {number|string} [color] - 填充颜色
 * @returns {{ container: Container, setValue: Function }}
 */
export function createProgressBar(width, height, value = 0, max = 100, color = COLORS.GREEN) {
  const container = new Container();

  const RADIUS = Math.min(height / 2, 6);
  const fillColor = typeof color === 'string' ? parseInt(color.replace('#', '0x'), 16) : color;

  // 底层背景
  const bgBar = new Graphics();
  bgBar.beginFill(0x000000, 0.6);
  bgBar.lineStyle(1, 0x333333, 0.5);
  bgBar.drawRoundedRect(0, 0, width, height, RADIUS);
  bgBar.endFill();
  container.addChild(bgBar);

  // 填充条
  const fillBar = new Graphics();
  container.addChild(fillBar);

  // 文字叠加
  const labelText = new Text('', makeStyle({
    fontSize: Math.max(12, height - 6),
    fill: '#ffffff',
    fontWeight: 'bold',
    stroke: '#000000',
    strokeThickness: 2,
  }));
  labelText.anchor.set(0.5);
  labelText.position.set(width / 2, height / 2);
  container.addChild(labelText);

  let _currentValue = value;
  let _max = max;

  /** 绘制填充条 */
  function drawFill(v) {
    const ratio = Math.max(0, Math.min(v / _max, 1));
    const fillW = Math.max(0, (width - 4) * ratio);

    fillBar.clear();
    if (fillW > 0) {
      fillBar.beginFill(fillColor, 0.9);
      fillBar.drawRoundedRect(2, 2, fillW, height - 4, RADIUS);
      fillBar.endFill();

      // 高光
      fillBar.beginFill(0xffffff, 0.12);
      fillBar.drawRoundedRect(2, 2, fillW, (height - 4) * 0.4, RADIUS);
      fillBar.endFill();
    }

    labelText.text = `${Math.floor(v)}/${_max}`;
  }

  drawFill(value);

  /**
   * 设置新值（带动画）
   * @param {number} newValue
   * @param {number} [newMax]
   */
  function setValue(newValue, newMax) {
    if (newMax !== undefined) _max = newMax;
    const from = _currentValue;
    const to = Math.max(0, Math.min(newValue, _max));
    _currentValue = to;

    tweenProp({ v: from }, 'v', from, to, ANIM.NORMAL, (v) => {
      drawFill(v);
    });
  }

  return { container, setValue };
}

// ══════════════════════════════════════════════════════════
// 4. createTopBar
// ══════════════════════════════════════════════════════════

/**
 * 创建顶部导航栏
 * @param {string} title - 标题文字
 * @param {boolean} [showBack=false] - 是否显示返回按钮
 * @returns {{ container: Container, onBack: Function }}
 */
export function createTopBar(title, showBack = false) {
  const BAR_W = SCREEN_W;
  const BAR_H = 80;

  const container = new Container();

  // 背景
  const bg = new Graphics();
  bg.beginFill(THEME.BG_DARK, 0.95);
  bg.lineStyle(0);
  bg.drawRect(0, 0, BAR_W, BAR_H);
  bg.endFill();
  // 底部金线
  bg.lineStyle(2, THEME.GOLD, 0.4);
  bg.moveTo(0, BAR_H);
  bg.lineTo(BAR_W, BAR_H);
  container.addChild(bg);

  // 标题
  const titleText = new Text(title, makeStyle({
    fontSize: 24,
    fill: '#ffc832',
    fontWeight: 'bold',
  }));
  titleText.anchor.set(0.5);
  titleText.position.set(BAR_W / 2, BAR_H / 2);
  container.addChild(titleText);

  // 返回按钮
  let _backCallback = null;

  if (showBack) {
    const btnContainer = new Container();
    btnContainer.eventMode = 'static';
    btnContainer.cursor = 'pointer';
    btnContainer.position.set(15, BAR_H / 2);
    // 显式扩大点击区域，确保触摸可靠
    btnContainer.hitArea = new Circle(0, 0, 28);

    // 箭头背景圆
    const btnBg = new Graphics();
    btnBg.beginFill(THEME.BG_CARD, 0.8);
    btnBg.lineStyle(1, THEME.GOLD, 0.3);
    btnBg.drawCircle(0, 0, 22);
    btnBg.endFill();
    btnContainer.addChild(btnBg);

    // 左箭头 "<"
    const arrow = new Text('<', makeStyle({
      fontSize: 24,
      fill: '#ffc832',
      fontWeight: 'bold',
    }));
    arrow.anchor.set(0.5);
    btnContainer.addChild(arrow);

    btnContainer.on('pointerdown', () => {
      btnContainer.scale.set(0.9);
    });
    btnContainer.on('pointerup', () => {
      btnContainer.scale.set(1.0);
      if (_backCallback) _backCallback();
    });
    btnContainer.on('pointerupoutside', () => {
      btnContainer.scale.set(1.0);
    });

    container.addChild(btnContainer);
  }

  return {
    container,
    onBack: (fn) => { _backCallback = fn; },
  };
}

// ══════════════════════════════════════════════════════════
// 5. createBottomNav
// ══════════════════════════════════════════════════════════

const NAV_TABS = [
  { id: 'home', label: '主页' },
  { id: 'forge', label: '熔炉' },
  { id: 'equip', label: '装备' },
  { id: 'rank', label: '排行' },
  { id: 'daily', label: '日常' },
];

/**
 * 创建底部导航栏
 * @param {string} [activeTab='home'] - 当前激活 tab id
 * @returns {{ container: Container, onTabChange: Function }}
 */
export function createBottomNav(activeTab = 'home') {
  const BAR_W = SCREEN_W;
  const BAR_H = 90;
  const TAB_COUNT = NAV_TABS.length;
  const TAB_W = BAR_W / TAB_COUNT;

  const container = new Container();
  container.position.set(0, SCREEN_H - BAR_H);

  // 背景
  const bg = new Graphics();
  bg.beginFill(THEME.BG_DARK, 0.95);
  bg.lineStyle(0);
  bg.drawRect(0, 0, BAR_W, BAR_H);
  bg.endFill();
  // 顶部金线
  bg.lineStyle(2, THEME.GOLD, 0.3);
  bg.moveTo(0, 0);
  bg.lineTo(BAR_W, 0);
  container.addChild(bg);

  const tabContainers = [];
  let _current = activeTab;
  let _tabCallback = null;

  /** 更新 tab 高亮状态 */
  function updateHighlight() {
    NAV_TABS.forEach((tab, i) => {
      const tc = tabContainers[i];
      const isActive = tab.id === _current;
      tc.label.style.fill = isActive ? '#ffc832' : '#888888';
      tc.label.style.fontSize = isActive ? 18 : 16;
      tc.label.style.fontWeight = isActive ? 'bold' : 'normal';
      tc.dot.visible = isActive;
    });
  }

  NAV_TABS.forEach((tab, i) => {
    const tc = new Container();
    tc.eventMode = 'static';
    tc.cursor = 'pointer';
    tc.position.set(i * TAB_W, 0);

    // 触摸区域
    const hitArea = new Graphics();
    hitArea.beginFill(0xffffff, 0.001);
    hitArea.drawRect(0, 0, TAB_W, BAR_H);
    hitArea.endFill();
    tc.addChild(hitArea);

    // 文字
    const label = new Text(tab.label, makeStyle({
      fontSize: 16,
      fill: '#888888',
      align: 'center',
    }));
    label.anchor.set(0.5, 0.5);
    label.position.set(TAB_W / 2, BAR_H / 2);
    tc.addChild(label);

    // 激活圆点指示器
    const dot = new Graphics();
    dot.beginFill(THEME.GOLD, 1);
    dot.drawCircle(TAB_W / 2, 12, 3);
    dot.endFill();
    dot.visible = false;
    tc.addChild(dot);

    tc.on('pointerdown', () => {
      tc.scale.set(0.95);
    });
    tc.on('pointerup', () => {
      tc.scale.set(1.0);
      _current = tab.id;
      updateHighlight();
      if (_tabCallback) _tabCallback(tab.id);
    });
    tc.on('pointerupoutside', () => {
      tc.scale.set(1.0);
    });

    container.addChild(tc);
    tabContainers.push({ container: tc, label, dot });
  });

  updateHighlight();

  return {
    container,
    onTabChange: (fn) => { _tabCallback = fn; },
  };
}

// ══════════════════════════════════════════════════════════
// 6. createCard
// ══════════════════════════════════════════════════════════

/**
 * 创建内容卡片
 * @param {number} x
 * @param {number} y
 * @param {number} width
 * @param {number} height
 * @returns {Container}
 */
export function createCard(x, y, width, height) {
  const container = new Container();
  container.position.set(x, y);

  // 背景
  const bg = new Graphics();
  bg.beginFill(THEME.BG_CARD, 0.8);
  bg.lineStyle(1, 0x2a2a4a, 0.5);
  bg.drawRoundedRect(0, 0, width, height, THEME.RADIUS_MD);
  bg.endFill();

  // 微妙顶部高光
  const hl = new Graphics();
  hl.beginFill(0xffffff, 0.03);
  hl.drawRoundedRect(1, 1, width - 2, height * 0.3, THEME.RADIUS_MD);
  hl.endFill();

  container.addChild(bg, hl);
  return container;
}

// ══════════════════════════════════════════════════════════
// 7. createToast
// ══════════════════════════════════════════════════════════

/**
 * 创建 Toast 提示
 * @param {string} msg - 提示文字
 * @param {number} [duration=2000] - 持续时间(ms)
 * @returns {Container}
 */
export function createToast(msg, duration = 2000) {
  const container = new Container();

  const PAD_X = 40;
  const PAD_Y = 16;

  // 先创建文字以计算宽度
  const text = new Text(msg, makeStyle({
    fontSize: 18,
    fill: '#ffffff',
    align: 'center',
  }));
  text.anchor.set(0.5);

  const bgW = text.width + PAD_X * 2;
  const bgH = text.height + PAD_Y * 2;

  // 背景
  const bg = new Graphics();
  bg.beginFill(0x000000, 0.8);
  bg.lineStyle(1, THEME.GOLD, 0.3);
  bg.drawRoundedRect(-bgW / 2, -bgH / 2, bgW, bgH, THEME.RADIUS_MD);
  bg.endFill();
  container.addChild(bg);
  container.addChild(text);

  // 居中定位
  container.position.set(SCREEN_W / 2, SCREEN_H / 2);

  // 动画：淡入 -> 等待 -> 淡出 -> 销毁
  container.alpha = 0;

  // 淡入
  tweenProp(container, 'alpha', 0, 1, 200, () => {});

  // 淡出并销毁
  setTimeout(() => {
    tweenProp(container, 'alpha', 1, 0, 300, (v) => {
      if (v <= 0 && container.parent) {
        container.parent.removeChild(container);
        container.destroy({ children: true });
      }
    });
  }, duration);

  return container;
}

// ══════════════════════════════════════════════════════════
// 8. createItemIcon
// ══════════════════════════════════════════════════════════

/**
 * 创建装备物品图标
 * @param {object} item - 物品数据 { icon, quality, refineLevel, name }
 * @param {number} [size=64] - 图标尺寸
 * @returns {Container}
 */
export function createItemIcon(item, size = 64) {
  const container = new Container();

  const qualityKey = item.quality || 'white';
  const qData = QUALITY[qualityKey] || QUALITY.white;
  const borderColor = qData.color;
  const glowColor = qData.glow;

  // 外发光
  if (qualityKey !== 'white') {
    const glow = new Graphics();
    glow.beginFill(glowColor, 0.15);
    glow.drawRoundedRect(-4, -4, size + 8, size + 8, THEME.RADIUS_SM + 2);
    glow.endFill();
    container.addChild(glow);
  }

  // 背景
  const bg = new Graphics();
  bg.beginFill(THEME.BG_CARD, 0.9);
  bg.lineStyle(2, borderColor, 0.8);
  bg.drawRoundedRect(0, 0, size, size, THEME.RADIUS_SM);
  bg.endFill();

  // 内部渐变效果
  const inner = new Graphics();
  inner.beginFill(0xffffff, 0.04);
  inner.drawRoundedRect(2, 2, size - 4, size * 0.4, THEME.RADIUS_SM - 1);
  inner.endFill();

  container.addChild(bg, inner);

  // 图标（emoji 或文字）
  const iconText = new Text(item.icon || '?', makeStyle({
    fontSize: size * 0.5,
    fill: '#ffffff',
    align: 'center',
  }));
  iconText.anchor.set(0.5);
  iconText.position.set(size / 2, size / 2);
  container.addChild(iconText);

  // 淬炼等级角标
  if (item.refineLevel && item.refineLevel > 0) {
    const badgeSize = 18;
    const badge = new Container();
    badge.position.set(size - badgeSize / 2, -badgeSize / 2 + 4);

    const badgeBg = new Graphics();
    badgeBg.beginFill(THEME.GOLD, 1);
    badgeBg.drawCircle(badgeSize / 2, badgeSize / 2, badgeSize / 2);
    badgeBg.endFill();
    badge.addChild(badgeBg);

    const badgeText = new Text(`+${item.refineLevel}`, makeStyle({
      fontSize: 11,
      fill: '#000000',
      fontWeight: 'bold',
    }));
    badgeText.anchor.set(0.5);
    badgeText.position.set(badgeSize / 2, badgeSize / 2);
    badge.addChild(badgeText);

    container.addChild(badge);
  }

  return container;
}

/**
 * 创建带图片的装备物品图标（异步加载）
 * @param {object} item - 物品数据 { icon, quality, refineLevel, name }
 * @param {number} [size=64] - 图标尺寸
 * @returns {Promise<Container>}
 */
export async function createItemImage(item, size = 64) {
  const container = new Container();

  const qualityKey = item.quality || 'white';
  const qData = QUALITY[qualityKey] || QUALITY.white;
  const borderColor = qData.color;
  const glowColor = qData.glow;

  // 外发光
  if (qualityKey !== 'white') {
    const glow = new Graphics();
    glow.beginFill(glowColor, 0.15);
    glow.drawRoundedRect(-4, -4, size + 8, size + 8, THEME.RADIUS_SM + 2);
    glow.endFill();
    container.addChild(glow);
  }

  // 背景
  const bg = new Graphics();
  bg.beginFill(THEME.BG_CARD, 0.9);
  bg.lineStyle(2, borderColor, 0.8);
  bg.drawRoundedRect(0, 0, size, size, THEME.RADIUS_SM);
  bg.endFill();
  container.addChild(bg);

  // 尝试加载图片
  const imagePath = EQUIP_QUALITY_IMAGES[qualityKey];
  let imageLoaded = false;
  if (imagePath) {
    try {
      const texture = assetLoader.isLoaded(imagePath)
        ? assetLoader.getTexture(imagePath)
        : await assetLoader.loadTexture(imagePath);
      if (texture) {
        const sprite = new Sprite(texture);
        sprite.width = size - 4;
        sprite.height = size - 4;
        sprite.position.set(2, 2);
        container.addChild(sprite);
        imageLoaded = true;
      }
    } catch (e) {
      // 图片加载失败，回退到emoji
    }
  }
  if (!imageLoaded) {
    // 回退到emoji
    const iconText = new Text(item.icon || '?', makeStyle({
      fontSize: size * 0.5,
      fill: '#ffffff',
      align: 'center',
    }));
    iconText.anchor.set(0.5);
    iconText.position.set(size / 2, size / 2);
    container.addChild(iconText);
  }

  // 淬炼等级角标
  if (item.refineLevel && item.refineLevel > 0) {
    const badgeSize = 18;
    const badge = new Container();
    badge.position.set(size - badgeSize / 2, -badgeSize / 2 + 4);

    const badgeBg = new Graphics();
    badgeBg.beginFill(THEME.GOLD, 1);
    badgeBg.drawCircle(badgeSize / 2, badgeSize / 2, badgeSize / 2);
    badgeBg.endFill();
    badge.addChild(badgeBg);

    const badgeText = new Text(`+${item.refineLevel}`, makeStyle({
      fontSize: 11,
      fill: '#000000',
      fontWeight: 'bold',
    }));
    badgeText.anchor.set(0.5);
    badgeText.position.set(badgeSize / 2, badgeSize / 2);
    badge.addChild(badgeText);

    container.addChild(badge);
  }

  return container;
}

/**
 * 创建角色图片
 * @param {string} classId - 职业ID
 * @param {number} width - 宽度
 * @param {number} height - 高度
 * @returns {Promise<Container>}
 */
export async function createCharacterImage(classId, width, height) {
  const container = new Container();
  const imagePath = CHARACTER_IMAGES[classId];

  if (imagePath) {
    try {
      const texture = assetLoader.isLoaded(imagePath)
        ? assetLoader.getTexture(imagePath)
        : await assetLoader.loadTexture(imagePath);
      if (texture) {
        const sprite = new Sprite(texture);
        sprite.width = width;
        sprite.height = height;
        container.addChild(sprite);
      }
    } catch (e) {
      // 图片加载失败，返回空容器（调用方会回退到emoji）
    }
  }

  return container;
}

/**
 * 创建技能图片
 * @param {string} skillId - 技能ID
 * @param {number} size - 尺寸
 * @returns {Promise<Container>}
 */
export async function createSkillImage(skillId, size) {
  const container = new Container();
  const imagePath = SKILL_IMAGES[skillId];

  if (imagePath && assetLoader.isLoaded(imagePath)) {
    const texture = assetLoader.getTexture(imagePath);
    const sprite = new Sprite(texture);
    sprite.width = size;
    sprite.height = size;
    container.addChild(sprite);
  }

  return container;
}

// ══════════════════════════════════════════════════════════
// 9. createDamageNumber
// ══════════════════════════════════════════════════════════

/**
 * 创建浮动伤害数字
 * @param {number|string} value - 伤害值
 * @param {'normal'|'crit'|'heal'|'element'} type - 类型
 * @returns {Container} 带有 startAnimation 方法
 */
export function createDamageNumber(value, type = 'normal') {
  const container = new Container();

  const styles = {
    normal: { fontSize: 36, fill: '#ffffff', stroke: '#000000', strokeThickness: 4 },
    crit: { fontSize: 52, fill: '#ffc832', stroke: '#000000', strokeThickness: 5, fontWeight: 'bold' },
    heal: { fontSize: 30, fill: '#44ff88', stroke: '#000000', strokeThickness: 3 },
    element: { fontSize: 34, fill: '#44ffff', stroke: '#000000', strokeThickness: 4 },
  };

  const s = styles[type] || styles.normal;
  const displayText = type === 'heal' ? `+${value}` : `${value}`;

  const text = new Text(displayText, makeStyle({
    fontSize: s.fontSize,
    fill: s.fill,
    stroke: s.stroke,
    strokeThickness: s.strokeThickness,
    fontWeight: s.fontWeight || 'bold',
  }));
  text.anchor.set(0.5);
  container.addChild(text);

  // 暴击特殊前缀
  if (type === 'crit') {
    const prefix = new Text('暴击!', makeStyle({
      fontSize: 20,
      fill: '#ffc832',
      stroke: '#000000',
      strokeThickness: 3,
      fontWeight: 'bold',
    }));
    prefix.anchor.set(0.5);
    prefix.position.set(0, -35);
    container.addChild(prefix);
  }

  // 治疗特殊前缀
  if (type === 'heal') {
    const prefix = new Text('恢复', makeStyle({
      fontSize: 16,
      fill: '#44ff88',
      stroke: '#000000',
      strokeThickness: 2,
    }));
    prefix.anchor.set(0.5);
    prefix.position.set(0, -28);
    container.addChild(prefix);
  }

  /**
   * 启动浮动动画（上漂 + 淡出）
   * @param {number} [startX=375] - 起始 x
   * @param {number} [startY=600] - 起始 y
   * @param {Function} [onComplete] - 动画完成回调
   */
  container.startAnimation = (startX = SCREEN_W / 2, startY = SCREEN_H * 0.45, onComplete) => {
    container.position.set(startX, startY);
    container.alpha = 1;

    const duration = ANIM.DAMAGE_FLOAT;
    const riseDistance = type === 'crit' ? -120 : -80;
    const startScale = type === 'crit' ? 1.5 : 1.0;

    container.scale.set(startScale);
    const startYPos = startY;

    const start = performance.now();
    const animate = () => {
      const elapsed = performance.now() - start;
      const t = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - t, 2);

      container.y = startYPos + riseDistance * ease;
      container.alpha = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;

      if (type === 'crit') {
        // 暴击缩放弹性
        const scaleT = t < 0.2 ? t / 0.2 : 1;
        const bounce = 1 + Math.sin(scaleT * Math.PI) * 0.3;
        container.scale.set(startScale * (1 - scaleT * 0.5) * bounce);
      }

      if (t < 1) {
        requestAnimationFrame(animate);
      } else {
        if (container.parent) {
          container.parent.removeChild(container);
          container.destroy({ children: true });
        }
        if (onComplete) onComplete();
      }
    };
    requestAnimationFrame(animate);
  };

  return container;
}

// ══════════════════════════════════════════════════════════
// 10. createScrollView
// ══════════════════════════════════════════════════════════

/**
 * 创建滚动视图
 * @param {number} width - 可见区域宽度
 * @param {number} height - 可见区域高度
 * @returns {{ container: Container, content: Container, scrollTo: Function }}
 */
export function createScrollView(width, height) {
  const container = new Container();

  // 内容容器（可在此添加子元素）
  const content = new Container();
  container.addChild(content);

  // 遮罩
  const mask = new Graphics();
  mask.beginFill(0xffffff);
  mask.drawRect(0, 0, width, height);
  mask.endFill();
  container.addChild(mask);
  content.mask = mask;

  // 滚动状态
  let scrollY = 0;
  let maxScrollY = 0;
  let isDragging = false;
  let lastPointerY = 0;
  let velocity = 0;
  let _destroyed = false;

  /** 更新最大滚动距离 */
  function updateMaxScroll() {
    const localBounds = content.getLocalBounds();
    const contentH = localBounds.height + localBounds.y;
    maxScrollY = Math.max(0, contentH - height);
  }

  // 设置容器为可交互（不遮挡子元素）
  container.eventMode = 'static';
  container.hitArea = new Rectangle(0, 0, width, height);

  container.on('pointerdown', (e) => {
    isDragging = true;
    lastPointerY = e.global.y;
    velocity = 0;
  });

  container.on('pointermove', (e) => {
    if (!isDragging) return;
    const dy = e.global.y - lastPointerY;
    lastPointerY = e.global.y;
    velocity = dy;
    scrollY += dy;

    // 边界弹性
    if (scrollY > 0) {
      scrollY = scrollY * 0.4;
    } else if (scrollY < -maxScrollY) {
      const over = scrollY + maxScrollY;
      scrollY = -maxScrollY + over * 0.4;
    }

    content.y = scrollY;
  });

  container.on('pointerup', () => {
    isDragging = false;
    snapBack();
  });

  container.on('pointerupoutside', () => {
    isDragging = false;
    snapBack();
  });

  // 惯性 + 回弹
  function snapBack() {
    if (_destroyed) return;
    updateMaxScroll();

    const friction = 0.92;
    const bounce = 0.15;

    const step = () => {
      if (isDragging || _destroyed) return;

      if (scrollY > 0) {
        scrollY *= (1 - bounce);
        if (scrollY < 1) scrollY = 0;
      } else if (scrollY < -maxScrollY) {
        const over = scrollY + maxScrollY;
        scrollY = -maxScrollY + over * (1 - bounce);
        if (scrollY > -maxScrollY - 1) scrollY = -maxScrollY;
      } else {
        velocity *= friction;
        scrollY += velocity;
        if (Math.abs(velocity) < 0.5) velocity = 0;
      }

      content.y = scrollY;

      const needsContinue =
        Math.abs(velocity) > 0.5 ||
        scrollY > 1 ||
        scrollY < -maxScrollY - 1;

      if (needsContinue) {
        requestAnimationFrame(step);
      }
    };

    if (Math.abs(velocity) > 0.5 || scrollY > 0 || scrollY < -maxScrollY) {
      requestAnimationFrame(step);
    }
  }

  /**
   * 滚动到指定位置
   * @param {number} y - 目标 y（负值表示向下滚动）
   * @param {boolean} [animated=true] - 是否动画
   */
  function scrollTo(y, animated = true) {
    updateMaxScroll();
    const target = Math.max(-maxScrollY, Math.min(0, y));
    if (animated) {
      tweenProp(content, 'y', content.y, target, ANIM.NORMAL, (v) => {
        scrollY = v;
      });
    } else {
      content.y = target;
      scrollY = target;
    }
  }

  // 滚轮支持
  container.on('wheel', (e) => {
    updateMaxScroll();
    scrollY -= e.deltaY * 0.8;
    if (scrollY > 0) scrollY = 0;
    if (scrollY < -maxScrollY) scrollY = -maxScrollY;
    content.y = scrollY;
  });

  return { container, content, scrollTo };
}
