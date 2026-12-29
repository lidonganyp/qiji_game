/**
 * 登录/注册/游客试玩场景 - 玄铁战纪
 * 深色背景 + 粒子星空 + 金光标题
 * 输入框使用 DOM 覆盖层：支持中文 IME 与移动端软键盘，并随 canvas 的实际显示区域对齐
 */
import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { game } from '../main.js';
import { SCREEN_W, SCREEN_H, COLORS } from '../config/constants.js';

const PARTICLE_COUNT = 60;
const API_BASE = '/api';
const FONT_FAMILY = 'Microsoft YaHei, sans-serif';

/* 校验口径与 server.js 的 /api/register 完全一致 */
const USERNAME_MIN = 3;
const USERNAME_MAX = 16;
const PASSWORD_MIN = 6;

/* 布局（设计坐标 750x1334） */
const FIELD_X = 135;
const FIELD_W = 480;
const FIELD_H = 70;
const USER_Y = 340;
const PASS_Y = 425;
const HINT_Y = 503;
const ERROR_Y = 526;
const BTN_Y = 570;
const BTN_W = 220;
const BTN_H = 64;
const BTN_GAP = 30;
const DIVIDER_Y = 656;
const GUEST_Y = 690;
const CONTINUE_Y = 770;
const FOOT_Y = 852;
const TOAST_Y = 950;

export class LoginScene {
  constructor(app) {
    this.app = app;
    this.container = new Container();
    this._particles = [];
    this._ticker = null;
    this._toastTimeout = null;
    this._toastContainer = null;
    this._busy = false;
    this._leaving = false;
    this._disposed = false;

    // DOM 覆盖层（输入框 + 错误提示）
    this._domRoot = null;
    this._domItems = [];
    this._userInput = null;
    this._passInput = null;
    this._errorEl = null;
    this._onResize = null;

    // 输入框回车提交登录；输入法组字期间的回车只用于上屏
    this._onInputKeydown = (e) => {
      if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
      e.preventDefault();
      this._handleAuth('/login', false);
    };
    this._onInput = () => this._showError('');
  }

  /* ===================== 生命周期 ===================== */

  async onEnter() {
    this._buildBackground();
    this._buildTitle();
    this._buildDomOverlay();
    this._buildButtons();
    this._startParticles();
  }

  onExit() {
    this._disposed = true;
    if (this._ticker) {
      this.app.ticker.remove(this._ticker);
      this._ticker = null;
    }
    if (this._toastTimeout) {
      clearTimeout(this._toastTimeout);
      this._toastTimeout = null;
    }
    this._teardownDom();
  }

  /* ===================== 背景 ===================== */

  _buildBackground() {
    // 深色渐变底
    const bg = new Graphics();
    bg.beginFill(COLORS.BG_DARK);
    bg.drawRect(0, 0, SCREEN_W, SCREEN_H);
    bg.endFill();
    this.container.addChild(bg);

    // 微妙的顶部渐变光晕
    const glow = new Graphics();
    glow.beginFill(0x1a1a3a, 0.35);
    glow.drawEllipse(SCREEN_W / 2, 180, 360, 200);
    glow.endFill();
    this.container.addChild(glow);

    // 粒子容器
    this._particleLayer = new Container();
    this.container.addChild(this._particleLayer);

    // 生成星星
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const star = new Graphics();
      const size = 1 + Math.random() * 2;
      const alpha = 0.3 + Math.random() * 0.7;
      star.beginFill(0xffffff, alpha);
      star.drawCircle(0, 0, size);
      star.endFill();
      star.x = Math.random() * SCREEN_W;
      star.y = Math.random() * SCREEN_H;
      star._speed = 0.15 + Math.random() * 0.4;
      star._drift = (Math.random() - 0.5) * 0.3;
      star._phase = Math.random() * Math.PI * 2;
      this._particleLayer.addChild(star);
      this._particles.push(star);
    }
  }

  _startParticles() {
    this._ticker = () => {
      for (const s of this._particles) {
        s.y -= s._speed;
        s.x += Math.sin(s._phase) * s._drift;
        s._phase += 0.01;
        // 缓慢闪烁
        s.alpha = 0.4 + Math.sin(s._phase * 2) * 0.3;
        if (s.y < -10) {
          s.y = SCREEN_H + 10;
          s.x = Math.random() * SCREEN_W;
        }
      }
    };
    this.app.ticker.add(this._ticker);
  }

  /* ===================== 标题 ===================== */

  _buildTitle() {
    // 主标题 - 金光效果
    const titleStyle = new TextStyle({
      fontFamily: 'Microsoft YaHei, SimHei, sans-serif',
      fontSize: 64,
      fontWeight: 'bold',
      fill: ['#ffc832', '#ffec80', '#ffc832'],
      fillGradientStops: [0, 0.5, 1],
      dropShadow: true,
      dropShadowColor: '#aa7700',
      dropShadowBlur: 16,
      dropShadowDistance: 0,
      letterSpacing: 8,
    });
    const title = new Text('玄铁战纪', titleStyle);
    title.anchor.set(0.5, 0);
    title.x = SCREEN_W / 2;
    title.y = 140;
    this.container.addChild(title);

    // 副标题
    const subtitle = new Text('放置类刷宝构筑RPG', {
      fontFamily: FONT_FAMILY,
      fontSize: 22,
      fill: '#aaaacc',
      letterSpacing: 4,
    });
    subtitle.anchor.set(0.5, 0);
    subtitle.x = SCREEN_W / 2;
    subtitle.y = 220;
    this.container.addChild(subtitle);

    // 装饰横线
    const line = new Graphics();
    line.lineStyle(1, COLORS.GOLD, 0.3);
    line.moveTo(SCREEN_W / 2 - 140, 260);
    line.lineTo(SCREEN_W / 2 + 140, 260);
    this.container.addChild(line);

    // 校验规则提示（与后端一致）
    const hint = new Text(
      `用户名 ${USERNAME_MIN}-${USERNAME_MAX} 个字符 · 密码至少 ${PASSWORD_MIN} 个字符`,
      { fontFamily: FONT_FAMILY, fontSize: 15, fill: '#666688' }
    );
    hint.anchor.set(0.5, 0);
    hint.x = SCREEN_W / 2;
    hint.y = HINT_Y;
    this.container.addChild(hint);
  }

  /* ===================== DOM 输入覆盖层 ===================== */

  _buildDomOverlay() {
    const root = document.createElement('div');
    root.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:20;pointer-events:none;';
    document.body.appendChild(root);
    this._domRoot = root;

    this._userInput = this._createInput({
      x: FIELD_X, y: USER_Y, w: FIELD_W, h: FIELD_H,
      type: 'text',
      name: 'username',
      placeholder: '用户名',
      maxLength: USERNAME_MAX,
      autocomplete: 'username',
    });
    this._passInput = this._createInput({
      x: FIELD_X, y: PASS_Y, w: FIELD_W, h: FIELD_H,
      type: 'password',
      name: 'password',
      placeholder: '密码',
      autocomplete: 'current-password',
    });

    // 错误提示（红色文字，校验失败与服务端错误都在这里可见）
    const error = document.createElement('div');
    error.style.cssText = [
      'position:absolute',
      'pointer-events:none',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'color:#ff6666',
      'font-family:"Microsoft YaHei",sans-serif',
      'white-space:nowrap',
      'overflow:hidden',
    ].join(';');
    root.appendChild(error);
    this._domItems.push({ el: error, x: 60, y: ERROR_Y, w: SCREEN_W - 120, h: 34, fontSize: 20, minFont: 12 });
    this._errorEl = error;

    this._onResize = () => this._layoutDom();
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onResize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', this._onResize);
    this._layoutDom();
  }

  _createInput(opt) {
    const el = document.createElement('input');
    el.type = opt.type;
    el.name = opt.name;
    el.placeholder = opt.placeholder;
    el.autocomplete = opt.autocomplete;
    el.spellcheck = false;
    if (opt.maxLength) el.maxLength = opt.maxLength;
    el.setAttribute('autocapitalize', 'off');
    el.setAttribute('autocorrect', 'off');
    el.setAttribute('enterkeyhint', 'go');
    el.style.cssText = [
      'position:absolute',
      'pointer-events:auto',
      'margin:0',
      'box-sizing:border-box',
      'border-style:solid',
      'border-color:#333355',
      'background:rgba(17,17,40,0.88)',
      'color:#e8e8f8',
      'font-family:"Microsoft YaHei",sans-serif',
      'outline:none',
      '-webkit-user-select:text',
      'user-select:text',
      'touch-action:manipulation',
    ].join(';');
    el.addEventListener('keydown', this._onInputKeydown);
    el.addEventListener('input', this._onInput);
    el.addEventListener('focus', () => { el.style.borderColor = '#ffc832'; });
    el.addEventListener('blur', () => { el.style.borderColor = '#333355'; });

    this._domRoot.appendChild(el);
    this._domItems.push({
      el,
      x: opt.x, y: opt.y, w: opt.w, h: opt.h,
      fontSize: 22,
      minFont: 16, // 低于 16px 会触发 iOS 聚焦自动放大
      radius: 12,
      border: 2,
      padX: 20,
    });
    return el;
  }

  /** 按 canvas 实际显示区域（object-fit: contain 后的内容区）换算 DOM 元素的像素位置 */
  _layoutDom() {
    if (!this._domRoot || this._disposed) return;
    const canvas = this.app.view;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const scale = Math.min(rect.width / SCREEN_W, rect.height / SCREEN_H);
    const originX = rect.left + (rect.width - SCREEN_W * scale) / 2;
    const originY = rect.top + (rect.height - SCREEN_H * scale) / 2;

    for (const it of this._domItems) {
      const s = it.el.style;
      s.left = (originX + it.x * scale) + 'px';
      s.top = (originY + it.y * scale) + 'px';
      s.width = (it.w * scale) + 'px';
      s.height = (it.h * scale) + 'px';
      s.fontSize = Math.max(it.minFont || 12, Math.round(it.fontSize * scale)) + 'px';
      if (it.radius) s.borderRadius = Math.round(it.radius * scale) + 'px';
      if (it.border) s.borderWidth = Math.max(1, Math.round(it.border * scale)) + 'px';
      if (it.padX) s.padding = '0 ' + Math.round(it.padX * scale) + 'px';
    }
  }

  _teardownDom() {
    if (this._onResize) {
      window.removeEventListener('resize', this._onResize);
      window.removeEventListener('orientationchange', this._onResize);
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', this._onResize);
      this._onResize = null;
    }
    if (this._domRoot) {
      // 先失焦收起软键盘，再移除节点（输入框上的监听随节点一起释放）
      const active = document.activeElement;
      if (active && this._domRoot.contains(active)) active.blur();
      this._domRoot.remove();
      this._domRoot = null;
    }
    this._domItems = [];
    this._userInput = null;
    this._passInput = null;
    this._errorEl = null;
  }

  _showError(msg) {
    if (this._errorEl) this._errorEl.textContent = msg || '';
  }

  /* ===================== 按钮 ===================== */

  _buildButtons() {
    // 登录 / 注册并列显示：左按钮右边缘 = 右按钮左边缘 - 间距，互不重叠
    const leftX = SCREEN_W / 2 - BTN_W - BTN_GAP / 2;
    const rightX = SCREEN_W / 2 + BTN_GAP / 2;

    this._createButton(leftX, BTN_Y, BTN_W, BTN_H, '登录', COLORS.GOLD, 0x332200, '#ffc832',
      () => this._handleAuth('/login', false));
    this._createButton(rightX, BTN_Y, BTN_W, BTN_H, '注册', 0x4488ff, 0x112244, '#66aaff',
      () => this._handleAuth('/register', true));

    // 分隔线
    const line = new Graphics();
    line.lineStyle(1, 0x333355, 0.8);
    line.moveTo(FIELD_X, DIVIDER_Y);
    line.lineTo(SCREEN_W / 2 - 30, DIVIDER_Y);
    line.moveTo(SCREEN_W / 2 + 30, DIVIDER_Y);
    line.lineTo(FIELD_X + FIELD_W, DIVIDER_Y);
    this.container.addChild(line);

    const or = new Text('或', { fontFamily: FONT_FAMILY, fontSize: 18, fill: '#666688' });
    or.anchor.set(0.5);
    or.position.set(SCREEN_W / 2, DIVIDER_Y);
    this.container.addChild(or);

    // 游客入口：服务端不可达时依然可用
    this._createButton(FIELD_X, GUEST_Y, FIELD_W, BTN_H, '游客试玩', 0x44cc88, 0x0d2a1c, '#66e0a0',
      () => this._handleGuest());

    if (game.save.hasGuestSave()) {
      this._createButton(FIELD_X, CONTINUE_Y, FIELD_W, BTN_H, '继续游客试玩', 0x44cc88, 0x0d2a1c, '#66e0a0',
        () => this._handleGuest());
    }

    const foot = new Text('游客试玩进度仅保存在本机，登录账号后可绑定', {
      fontFamily: FONT_FAMILY,
      fontSize: 15,
      fill: '#555577',
    });
    foot.anchor.set(0.5, 0);
    foot.x = SCREEN_W / 2;
    foot.y = FOOT_Y;
    this.container.addChild(foot);
  }

  _createButton(x, y, w, h, label, color, bgColor, textColor, handler) {
    const group = new Container();
    group.x = x;
    group.y = y;
    this.container.addChild(group);

    const bg = new Graphics();
    bg.lineStyle(2, color, 0.8);
    bg.beginFill(bgColor, 0.9);
    bg.drawRoundedRect(0, 0, w, h, 14);
    bg.endFill();
    group.addChild(bg);

    const text = new Text(label, {
      fontFamily: FONT_FAMILY,
      fontSize: 24,
      fontWeight: 'bold',
      fill: textColor,
    });
    text.anchor.set(0.5, 0.5);
    text.x = w / 2;
    text.y = h / 2;
    group.addChild(text);

    group.eventMode = 'static';
    group.cursor = 'pointer';

    group.on('pointerdown', () => {
      bg.tint = 0xaaaaaa;
    });
    group.on('pointerup', () => {
      bg.tint = 0xffffff;
      handler();
    });
    group.on('pointerupoutside', () => {
      bg.tint = 0xffffff;
    });
  }

  /* ===================== 登录 / 注册 ===================== */

  _validate(username, password) {
    if (!username || !password) return '请输入用户名和密码';
    if (username.length < USERNAME_MIN || username.length > USERNAME_MAX) {
      return `用户名${USERNAME_MIN}-${USERNAME_MAX}个字符`;
    }
    if (password.length < PASSWORD_MIN) return `密码至少${PASSWORD_MIN}个字符`;
    return '';
  }

  async _handleAuth(endpoint, isRegister) {
    if (this._busy || this._leaving) return;
    const username = (this._userInput?.value || '').trim();
    const password = this._passInput?.value || '';

    const invalid = this._validate(username, password);
    if (invalid) {
      this._showError(invalid);
      return;
    }

    this._showError('');
    this._setBusy(true);
    try {
      const data = await this._postJson(API_BASE + endpoint, { username, password });
      if (!data) return; // 失败原因已在 _postJson 中提示

      game.state.setAuthToken(data.token);
      game.state.setUserId(data.userId);
      game.state.setDisplayName(data.displayName || username);
      game.state.setGuest(false);
      game.socket.connect(data.token);

      this._showToast(isRegister ? '注册成功！' : '登录成功！', COLORS.GREEN);

      // 先绑定游客存档，再拉取服务端存档
      const bind = await game.save.bindGuestToAccount();
      if (bind === 'bound') this._showToast('游客存档已绑定账号', COLORS.GREEN);
      else if (bind === 'failed') this._showToast('游客存档绑定失败，可稍后重试', COLORS.RED);

      const loaded = await game.save.loadServer();
      if (loaded === 'error') {
        // 区分「服务端无存档」与「加载失败」：失败时不能进建角，否则会用空存档覆盖服务端数据
        this._showError('读取存档失败，请检查网络后重试（可先使用游客试玩）');
        return;
      }
      await this._delay(bind === 'bound' ? 900 : 400);
      this._goto(loaded === true ? 'main' : 'createChar');
    } catch (err) {
      console.error('[LoginScene] 登录流程异常：', err);
      this._showError('登录流程异常：' + (err && err.message ? err.message : '未知错误'));
    } finally {
      if (!this._leaving) this._setBusy(false);
    }
  }

  /** 发起登录/注册请求；失败时给出可见提示并返回 null */
  async _postJson(url, body) {
    let resp;
    try {
      resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch (err) {
      console.warn('[LoginScene] 请求失败：', err.message);
      this._showError('无法连接服务器，可先使用游客试玩');
      return null;
    }

    let data = null;
    try {
      data = await resp.json();
    } catch (e) {
      data = null;
    }

    if (resp.status >= 500 || (resp.ok && !data)) {
      this._showError(`服务器异常（HTTP ${resp.status}），可先使用游客试玩`);
      return null;
    }
    if (!resp.ok) {
      this._showError((data && data.error) || `请求失败（HTTP ${resp.status}）`);
      return null;
    }
    if (!data.token) {
      this._showError('服务器返回数据异常');
      return null;
    }
    return data;
  }

  /* ===================== 游客试玩 ===================== */

  async _handleGuest() {
    if (this._busy || this._leaving) return;
    this._showError('');
    this._setBusy(true);
    try {
      // 已有游客存档：直接续玩，不重复建角
      if (game.save.hasGuestSave() && game.save.loadGuestSave()) {
        this._goto('main');
        return;
      }
      game.state.setGuest(true);
      this._goto('createChar', { guest: true });
    } finally {
      if (!this._leaving) this._setBusy(false);
    }
  }

  /* ===================== 工具 ===================== */

  _setBusy(flag) {
    this._busy = flag;
    if (this._domRoot) this._domRoot.style.opacity = flag ? '0.6' : '1';
  }

  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /** 切换场景（场景管理器处于过渡动画时会忽略请求，这里重试直到生效） */
  async _goto(name, params) {
    this._leaving = true;
    for (let i = 0; i < 20 && !this._disposed; i++) {
      await game.scene.goto(name, params);
      if (game.scene.getCurrentName() === name) return;
      await this._delay(100);
    }
  }

  /* ===================== Toast ===================== */

  _showToast(msg, color) {
    if (this._toastContainer) {
      this.container.removeChild(this._toastContainer);
      this._toastContainer.destroy({ children: true });
      this._toastContainer = null;
    }
    if (this._toastTimeout) clearTimeout(this._toastTimeout);

    const hexColor = typeof color === 'number' ? color : COLORS.WHITE;
    const toast = new Container();
    const text = new Text(msg, {
      fontFamily: FONT_FAMILY,
      fontSize: 18,
      fill: hexColor,
    });
    text.anchor.set(0.5, 0.5);

    const w = Math.min(SCREEN_W - 40, text.width + 60);
    const h = 46;
    const bg = new Graphics();
    bg.beginFill(0x111128, 0.94);
    bg.lineStyle(1, hexColor, 0.6);
    bg.drawRoundedRect(-w / 2, -h / 2, w, h, 10);
    bg.endFill();
    toast.addChild(bg);
    toast.addChild(text);

    toast.position.set(SCREEN_W / 2, TOAST_Y);
    toast.alpha = 0;

    this.container.addChild(toast);
    this._toastContainer = toast;

    // 淡入
    const start = Date.now();
    const fadeIn = () => {
      if (this._disposed) return;
      toast.alpha = Math.min((Date.now() - start) / 200, 1);
      if (toast.alpha < 1) requestAnimationFrame(fadeIn);
    };
    fadeIn();

    // 淡出后移除
    this._toastTimeout = setTimeout(() => {
      const fadeStart = Date.now();
      const fadeOut = () => {
        if (this._disposed) return;
        const t = Math.min((Date.now() - fadeStart) / 300, 1);
        toast.alpha = 1 - t;
        if (t < 1) {
          requestAnimationFrame(fadeOut);
        } else if (this._toastContainer === toast) {
          this.container.removeChild(toast);
          toast.destroy({ children: true });
          this._toastContainer = null;
        }
      };
      fadeOut();
    }, 2200);
  }
}
