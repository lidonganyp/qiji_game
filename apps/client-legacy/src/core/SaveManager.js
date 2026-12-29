/**
 * 存档管理器 - localStorage + 服务器同步
 * 失败必须可见：服务端 4xx/5xx 会通过 save:failed 事件抛出，不再静默吞掉。
 */
const LOCAL_KEY = 'xuantie_save';
const GUEST_KEY = 'xuantie_guest_save';

export class SaveManager {
  constructor(state, events) {
    this._state = state;
    this._events = events;
    this._saving = false;
    this._ready = false;
    this._lastError = null;
  }

  /** 存档已载入（账号或游客）后才允许自动存档，避免覆盖服务端存档 */
  markReady() { this._ready = true; }
  isReady() { return this._ready; }
  get lastError() { return this._lastError; }

  /** 保存到 localStorage + 服务器（游客只写本地） */
  async save() {
    if (!this._ready || this._saving) return { ok: false, skipped: true };
    this._saving = true;
    try {
      // 记录最后在线时刻，供下次登录计算离线收益（docs/02 §24.4）
      this._state.set('lastSaveTime', Date.now());
      const data = this._state.toSaveData();
      const json = JSON.stringify(data);
      const guest = this._state.isGuest();
      localStorage.setItem(guest ? GUEST_KEY : LOCAL_KEY, json);

      const token = this._state.getAuthToken();
      if (!guest && token) {
        return await this._saveServer(data, token);
      }
      this._events.emit('save:success', { local: true });
      return { ok: true, local: true };
    } catch (e) {
      this._lastError = e.message;
      this._events.emit('save:failed', e.message);
      return { ok: false, error: e.message };
    } finally {
      this._saving = false;
    }
  }

  async _saveServer(data, token) {
    try {
      const resp = await fetch('/api/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token,
        },
        body: JSON.stringify({ saveData: data }),
      });
      if (!resp.ok) {
        const body = await resp.json().catch(() => ({}));
        const msg = body.error || `存档失败（HTTP ${resp.status}）`;
        this._lastError = msg;
        this._events.emit('save:failed', msg);
        return { ok: false, error: msg, code: body.code };
      }
      this._lastError = null;
      this._events.emit('save:success', { local: false });
      return { ok: true };
    } catch (e) {
      this._lastError = e.message;
      this._events.emit('save:failed', '网络异常，存档仅保存在本地');
      return { ok: false, error: e.message };
    }
  }

  /** 从 localStorage 加载（账号缓存优先，其次游客存档） */
  loadLocal() {
    for (const key of [LOCAL_KEY, GUEST_KEY]) {
      try {
        const json = localStorage.getItem(key);
        if (!json) continue;
        const data = JSON.parse(json);
        this._state.loadFrom(data);
        this._state.setGuest(key === GUEST_KEY);
        this._ready = true;
        return true;
      } catch (e) {
        console.warn('[SaveManager] Local load failed:', e);
      }
    }
    return false;
  }

  /** 是否存在游客存档 */
  hasGuestSave() {
    return !!localStorage.getItem(GUEST_KEY);
  }

  /** 只读取游客存档（用于"继续游客试玩"） */
  loadGuestSave() {
    try {
      const json = localStorage.getItem(GUEST_KEY);
      if (!json) return false;
      this._state.loadFrom(JSON.parse(json));
      this._state.setGuest(true);
      this._ready = true;
      return true;
    } catch (e) {
      console.warn('[SaveManager] Guest load failed:', e);
      return false;
    }
  }

  /**
   * 从服务器加载
   * @returns {Promise<true|false|'error'>} true=已载入；false=服务端明确没有存档；'error'=网络或服务端异常
   */
  async loadServer() {
    const token = this._state.getAuthToken();
    if (!token) return false;
    try {
      const resp = await fetch('/api/load', {
        headers: { Authorization: 'Bearer ' + token },
      });
      if (resp.ok) {
        const result = await resp.json();
        if (result && result.saveData) {
          this._state.loadFrom(result.saveData);
          this._state.setGuest(false);
          this._ready = true;
          return true;
        }
        return false;
      }
      return 'error';
    } catch (e) {
      console.warn('[SaveManager] Server load failed:', e);
      return 'error';
    }
  }

  /**
   * 游客存档绑定账号：登录后若服务端没有存档，则把本地游客存档上传；
   * 服务端已有存档时保留服务端存档，游客存档继续留在本地不覆盖。
   * @returns {Promise<'bound'|'kept'|'none'|'failed'>}
   */
  async bindGuestToAccount() {
    const json = localStorage.getItem(GUEST_KEY);
    const token = this._state.getAuthToken();
    if (!json || !token) return 'none';
    let hasServerSave = false;
    try {
      const resp = await fetch('/api/load', { headers: { Authorization: 'Bearer ' + token } });
      if (resp.ok) {
        const body = await resp.json();
        hasServerSave = !!(body && body.saveData);
      } else {
        return 'failed';
      }
    } catch (e) {
      return 'failed';
    }
    if (hasServerSave) return 'kept';

    try {
      const data = JSON.parse(json);
      const result = await this._saveServer(data, token);
      if (result.ok) {
        localStorage.removeItem(GUEST_KEY);
        localStorage.setItem(LOCAL_KEY, json);
        return 'bound';
      }
      return 'failed';
    } catch (e) {
      return 'failed';
    }
  }

  /** 清除本地存档（账号缓存与游客存档） */
  clear() {
    localStorage.removeItem(LOCAL_KEY);
    localStorage.removeItem(GUEST_KEY);
    this._ready = false;
  }
}
