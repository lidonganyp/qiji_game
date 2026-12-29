/**
 * 事件总线 - 解耦模块间通信
 */
export class EventBus {
  constructor() {
    this._listeners = new Map();
  }

  /**
   * 监听事件
   * @param {string} event
   * @param {Function} fn
   * @returns {Function} 取消监听函数
   */
  on(event, fn) {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, new Set());
    }
    this._listeners.get(event).add(fn);
    return () => this.off(event, fn);
  }

  /**
   * 监听一次
   */
  once(event, fn) {
    const wrapper = (...args) => {
      this.off(event, wrapper);
      fn(...args);
    };
    return this.on(event, wrapper);
  }

  /**
   * 取消监听
   */
  off(event, fn) {
    const set = this._listeners.get(event);
    if (set) set.delete(fn);
  }

  /**
   * 触发事件
   */
  emit(event, ...args) {
    const set = this._listeners.get(event);
    if (set) {
      set.forEach(fn => {
        try { fn(...args); } catch (e) { console.error(`[EventBus] ${event}`, e); }
      });
    }
  }

  /**
   * 清除所有监听
   */
  clear() {
    this._listeners.clear();
  }
}
