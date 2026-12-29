/**
 * 转生场景 - 玄铁战纪
 * 当前境界 / 下一转要求 / 渡劫 / 转生属性点分配
 * 画布 750x1334 竖屏
 */
import { Container, Graphics, Text } from 'pixi.js';
import { game } from '../main.js';
import { COLORS, FONT, QUALITY, SCREEN_W, SCREEN_H } from '../config/constants.js';
import {
  createTopBar,
  createBottomNav,
  createPanel,
  createButton,
  createScrollView,
  createToast,
} from '../display/UIComponents.js';

/* ================================================================
   布局常量
   ================================================================ */
const TOP_BAR_H = 80;
const BOTTOM_NAV_H = 90;
const CONTENT_Y = TOP_BAR_H;
const CONTENT_H = SCREEN_H - CONTENT_Y - BOTTOM_NAV_H;

const CARD_X = 20;
const CARD_W = SCREEN_W - CARD_X * 2;

const CUR_PANEL_Y = 10;
const CUR_PANEL_H = 160;
const NEXT_PANEL_Y = CUR_PANEL_Y + CUR_PANEL_H + 10;
const NEXT_PANEL_H = 280;
const ACTION_Y = NEXT_PANEL_Y + NEXT_PANEL_H + 16;
const BTN_W = 320;
const BTN_H = 60;
const ATTR_PANEL_Y = ACTION_Y + 44 + BTN_H + 44;
const ATTR_PANEL_H = 350;
const ATTR_ROW_H = 50;
const ATTR_BTN_W = 64;
const ATTR_BTN_H = 40;

/** 五维（转生属性点可分配） */
const ATTRS = [
  { key: 'str', label: '力量' },
  { key: 'int', label: '智力' },
  { key: 'agi', label: '敏捷' },
  { key: 'vit', label: '体力' },
  { key: 'spi', label: '精神' },
];

/* ================================================================
   RebirthScene
   ================================================================ */
export class RebirthScene {
  constructor(app) {
    this.app = app;
    this.container = new Container();
    this._listeners = [];
    this._exited = false;
    this._scroll = null;
  }

  /* ===================== 生命周期 ===================== */

  async onEnter() {
    this._buildBackground();
    this._buildTopBar();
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
    const topBar = createTopBar('转生', true);
    topBar.onBack(() => game.scene.back());
    this.container.addChild(topBar.container);
  }

  _buildBottomNav() {
    const nav = createBottomNav('rebirth');
    nav.onTabChange(tab => {
      const map = { home: 'main', forge: 'forge', equip: 'equip', rank: 'social', daily: 'daily' };
      const target = map[tab];
      if (target && target !== 'rebirth') game.scene.goto(target);
    });
    this.container.addChild(nav.container);
  }

  /* ===================== 内容 ===================== */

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

    const info = game.state.getRebirthInfo();
    const check = game.state.canRebirth();

    this._buildCurrentPanel(inner, info);
    this._buildNextPanel(inner, info);
    this._buildAction(inner, check);
    this._buildAttrPanel(inner, info);

    this.container.addChild(scrollView);
  }

  /** 当前境界 */
  _buildCurrentPanel(inner, info) {
    const panel = createPanel(0, CUR_PANEL_Y, CARD_W, CUR_PANEL_H, '当前境界');
    inner.addChild(panel.container);

    const title = new Text(`${info.rebirth} 转 · ${info.name}`, {
      ...FONT.TITLE,
      fontSize: 22,
      fill: '#ffc832',
      fontWeight: 'bold',
    });
    title.position.set(20, 8);
    panel.content.addChild(title);

    const bonus = new Text(
      `连击上限 ${info.comboCap}　　经验倍率 x${info.expMult}`,
      {
        ...FONT.BODY,
        fontSize: 15,
        fill: '#cccccc',
      }
    );
    bonus.position.set(20, 50);
    panel.content.addChild(bonus);

    const level = game.state.get('level') || 1;
    const own = new Text(`当前等级 Lv.${level}　　渡劫丹 ${info.pills}　　转生后等级重置为 1`, {
      ...FONT.BODY,
      fontSize: 15,
      fill: '#aaaaaa',
    });
    own.position.set(20, 78);
    panel.content.addChild(own);
  }

  /** 下一转要求表 */
  _buildNextPanel(inner, info) {
    const next = info.next;
    const panel = createPanel(
      0, NEXT_PANEL_Y, CARD_W, NEXT_PANEL_H,
      next ? `下一转：${next.name}` : '下一转'
    );
    inner.addChild(panel.container);

    if (!next) {
      const maxText = new Text('已达最高转生境界', {
        ...FONT.SUBTITLE,
        fontSize: 18,
        fill: '#ff8844',
        fontWeight: 'bold',
      });
      maxText.position.set(20, 8);
      panel.content.addChild(maxText);
      return;
    }

    const layer = game.state.get('maxUnlockedLayer') || 1;
    const cleared = game.state.get('stageBossCleared') || 0;
    const layerOk = layer >= next.forgeLayer && cleared >= next.forgeLayer;
    const pillsOk = info.pills >= next.pills;
    const qualityLabel = QUALITY[next.equipQuality]?.label || next.equipQuality;

    const rows = [
      { label: '熔炉要求', value: `通关第 ${next.forgeLayer} 层阶段BOSS（当前最高 ${layer} 层）`, fill: layerOk ? '#44ff88' : '#ff6666' },
      { label: '装备要求', value: `全套 +${next.equipRefine} ${qualityLabel}（8 槽）`, fill: '#cccccc' },
      { label: '渡劫丹', value: `${info.pills}/${next.pills}`, fill: pillsOk ? '#44ff88' : '#ff6666' },
      { label: '成功率', value: `${Math.round(next.rate * 100)}%`, fill: '#ffc832' },
      { label: '成功后属性点', value: `+${next.points}`, fill: '#44ffff' },
      { label: '连击上限', value: `${next.comboCap}`, fill: '#cccccc' },
      { label: '经验倍率', value: `x${next.expMult}`, fill: '#cccccc' },
    ];

    let rowY = 8;
    rows.forEach(row => {
      const label = new Text(row.label, {
        ...FONT.BODY,
        fontSize: 15,
        fill: '#888888',
      });
      label.position.set(20, rowY);
      panel.content.addChild(label);

      const value = new Text(row.value, {
        ...FONT.BODY,
        fontSize: 15,
        fill: row.fill,
        fontWeight: 'bold',
      });
      value.position.set(180, rowY);
      panel.content.addChild(value);

      rowY += 30;
    });
  }

  /** 条件检查 + 渡劫按钮 */
  _buildAction(inner, check) {
    const checkText = new Text(
      check.ok ? '✅ 条件已满足，可以渡劫' : `❌ ${check.reason}`,
      {
        ...FONT.BODY,
        fontSize: 15,
        fill: check.ok ? '#44ff88' : '#ff6666',
        wordWrap: true,
        breakWords: true,
        wordWrapWidth: CARD_W,
      }
    );
    checkText.anchor.set(0.5, 0);
    checkText.position.set(CARD_W / 2, ACTION_Y);
    inner.addChild(checkText);

    const btn = createButton('渡劫', BTN_W, BTN_H, {
      bg: 0x332200,
      border: COLORS.GOLD,
      textColor: '#ffc832',
      fontSize: 22,
    });
    btn.container.position.set((CARD_W - BTN_W) / 2, ACTION_Y + 44);
    if (!check.ok) btn.container.alpha = 0.5;
    btn.onClick(() => this._attemptRebirth());
    inner.addChild(btn.container);

    const note = new Text('渡劫失败不降级，材料不退', {
      ...FONT.SMALL,
      fontSize: 13,
      fill: '#888888',
    });
    note.anchor.set(0.5, 0);
    note.position.set(CARD_W / 2, ACTION_Y + 44 + BTN_H + 12);
    inner.addChild(note);
  }

  /** 转生属性点分配 */
  _buildAttrPanel(inner, info) {
    const available = info.pointsTotal - info.pointsUsed;
    const panel = createPanel(0, ATTR_PANEL_Y, CARD_W, ATTR_PANEL_H, '属性点分配');
    inner.addChild(panel.container);

    const header = new Text(
      `可用点数 ${available}　（总计 ${info.pointsTotal}，已分配 ${info.pointsUsed}）`,
      {
        ...FONT.BODY,
        fontSize: 15,
        fill: available > 0 ? '#44ffff' : '#888888',
        fontWeight: 'bold',
      }
    );
    header.position.set(20, 6);
    panel.content.addChild(header);

    ATTRS.forEach((attr, i) => {
      const rowY = 40 + i * ATTR_ROW_H;

      const label = new Text(attr.label, {
        ...FONT.SUBTITLE,
        fontSize: 16,
        fill: '#ffffff',
        fontWeight: 'bold',
      });
      label.position.set(20, rowY + 8);
      panel.content.addChild(label);

      const allocated = new Text(`已分配 ${info.attrBonus[attr.key] || 0}`, {
        ...FONT.BODY,
        fontSize: 15,
        fill: '#ffc832',
      });
      allocated.position.set(180, rowY + 10);
      panel.content.addChild(allocated);

      const btn = createButton('+1', ATTR_BTN_W, ATTR_BTN_H, {
        bg: 0x332200,
        border: COLORS.GOLD,
        textColor: '#ffc832',
        fontSize: 18,
      });
      btn.container.position.set(CARD_W - ATTR_BTN_W - 20, rowY + 2);
      // 无可用点数时置灰
      if (available <= 0) btn.container.alpha = 0.4;
      btn.onClick(() => this._allocate(attr.key));
      panel.content.addChild(btn.container);

      const divider = new Graphics();
      divider.lineStyle(1, 0x2a2a4a, 0.4);
      divider.moveTo(20, rowY + ATTR_ROW_H - 2);
      divider.lineTo(CARD_W - 20, rowY + ATTR_ROW_H - 2);
      panel.content.addChild(divider);
    });
  }

  /* ===================== 渡劫 / 加点 ===================== */

  _attemptRebirth() {
    const res = game.state.attemptRebirth();
    if (!res.ok) {
      this._toast(res.reason || '条件未满足');
      return;
    }
    if (res.success) {
      game.audio?.play('sfx_refine_success');
      this._toast(`渡劫成功！晋升为「${res.stage.name}」`);
    } else {
      game.audio?.play('sfx_refine_fail');
      this._toast('渡劫失败：不降级、材料不退');
    }
    this._rebuildContent();
  }

  _allocate(attr) {
    const res = game.state.allocateRebirthPoint(attr);
    if (!res.ok) {
      this._toast(res.reason || '没有可用属性点');
      return;
    }
    game.audio?.play('sfx_choice_select');
    this._rebuildContent();
  }

  /* ===================== Toast ===================== */

  _toast(msg) {
    this.container.addChild(createToast(msg, 2000));
  }
}
