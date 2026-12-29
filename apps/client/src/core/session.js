const TOKEN_KEY = 'qiji_token';

/** 客户端会话：token / 玩家快照 / 服务端权威属性（只读展示用） */
export const session = {
  token: localStorage.getItem(TOKEN_KEY) || '',
  userId: null,
  displayName: '',
  classId: '',
  snapshot: null,
  stats: null,

  setToken(token) {
    this.token = token || '';
    if (this.token) localStorage.setItem(TOKEN_KEY, this.token);
    else localStorage.removeItem(TOKEN_KEY);
  },

  async guestLogin(name) {
    const resp = await fetch('/api/auth/guest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name || undefined, token: this.token || undefined }),
    });
    if (!resp.ok) throw new Error(`游客登录失败（${resp.status}）`);
    const data = await resp.json();
    this.setToken(data.token);
    this.userId = data.userId;
    this.displayName = data.displayName;
    return data;
  },

  applySnapshot(snapshot) {
    this.snapshot = snapshot;
    this.stats = snapshot?.stats || null;
    this.classId = snapshot?.classId || this.classId;
    this.displayName = snapshot?.displayName || this.displayName;
  },
};
