/**
 * 场景管理器 - 替代MVP中的render() switch分发
 * 支持场景切换动画、生命周期管理
 */
import { Container } from 'pixi.js';
import { ANIM } from '../config/constants.js';

export class SceneManager {
  constructor(app) {
    this._app = app;
    this._scenes = new Map();      // name -> SceneClass
    this._current = null;          // 当前场景实例
    this._currentName = '';
    this._transitioning = false;
    this._history = [];            // 场景历史栈
  }

  /** 注册场景 */
  register(name, SceneClass) {
    this._scenes.set(name, SceneClass);
  }

  /** 切换到指定场景 */
  async goto(name, params = {}) {
    if (this._transitioning) return;
    if (name === this._currentName) return;

    this._transitioning = true;

    // 保存历史
    if (this._currentName) {
      this._history.push(this._currentName);
      if (this._history.length > 20) this._history.shift();
    }

    const SceneClass = this._scenes.get(name);
    if (!SceneClass) {
      console.error(`[SceneManager] Unknown scene: ${name}`);
      this._transitioning = false;
      return;
    }

    // 退出旧场景
    if (this._current) {
      await this._fadeOut(this._current.container);
      if (this._current.onExit) this._current.onExit();
      this._app.stage.removeChild(this._current.container);
      this._current.container.destroy({ children: true });
    }

    // 创建新场景
    const scene = new SceneClass(this._app);
    this._current = scene;
    this._currentName = name;

    // 初始化场景
    scene.container.alpha = 0;
    this._app.stage.addChild(scene.container);

    if (scene.onEnter) await scene.onEnter(params);

    // 淡入
    await this._fadeIn(scene.container);

    this._transitioning = false;
  }

  /** 返回上一个场景（不记录历史） */
  async back() {
    if (this._history.length === 0) return;
    const prev = this._history.pop();

    // 直接切换场景，不调用goto（避免记录历史）
    if (this._transitioning) return;
    this._transitioning = true;

    const SceneClass = this._scenes.get(prev);
    if (!SceneClass) {
      this._transitioning = false;
      return;
    }

    // 退出旧场景
    if (this._current) {
      await this._fadeOut(this._current.container);
      if (this._current.onExit) this._current.onExit();
      this._app.stage.removeChild(this._current.container);
      this._current.container.destroy({ children: true });
    }

    // 创建新场景
    const scene = new SceneClass(this._app);
    this._current = scene;
    this._currentName = prev;

    scene.container.alpha = 0;
    this._app.stage.addChild(scene.container);
    if (scene.onEnter) await scene.onEnter({});
    await this._fadeIn(scene.container);

    this._transitioning = false;
  }

  /** 获取当前场景名 */
  getCurrentName() {
    return this._currentName;
  }

  /** 淡入动画 */
  _fadeIn(container) {
    return new Promise(resolve => {
      const start = Date.now();
      const tick = () => {
        try {
          const elapsed = Date.now() - start;
          const t = Math.min(elapsed / ANIM.SCREEN_TRANSITION, 1);
          container.alpha = t;
          if (t < 1) requestAnimationFrame(tick);
          else resolve();
        } catch (e) {
          resolve(); // 容器已销毁时安全退出
        }
      };
      tick();
    });
  }

  /** 淡出动画 */
  _fadeOut(container) {
    return new Promise(resolve => {
      const start = Date.now();
      const tick = () => {
        try {
          const elapsed = Date.now() - start;
          const t = Math.min(elapsed / ANIM.SCREEN_TRANSITION, 1);
          container.alpha = 1 - t;
          if (t < 1) requestAnimationFrame(tick);
          else resolve();
        } catch (e) {
          resolve(); // 容器已销毁时安全退出
        }
      };
      tick();
    });
  }
}
