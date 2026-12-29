import Phaser from 'phaser';
import { session } from '../core/session.js';

/** 游客登录（DOM 表单）：无需账号密码，token 持久化后可直接继续 */
export default class AuthScene extends Phaser.Scene {
  constructor() {
    super('Auth');
  }

  create() {
    const net = this.registry.get('net');
    const hud = this.registry.get('hud');
    hud.hideAll();

    let layer = document.getElementById('auth-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'auth-layer';
      layer.innerHTML = `
        <div class="dialog">
          <h2>奇记 · 勇者森林</h2>
          <p>游客登录即可试玩：无需账号密码，进度自动存在本机服务端。</p>
          <input id="auth-name" data-testid="auth-name" maxlength="16" placeholder="给自己起个名字（可留空）" />
          <button id="auth-start" data-testid="auth-start">游客进入</button>
          <div id="auth-status" data-testid="auth-status"></div>
        </div>`;
      hud.uiRoot.appendChild(layer);
    }
    layer.classList.add('open');

    const nameInput = layer.querySelector('#auth-name');
    const startBtn = layer.querySelector('#auth-start');
    const status = layer.querySelector('#auth-status');

    const start = async () => {
      if (startBtn.disabled) return;
      startBtn.disabled = true;
      status.textContent = '正在连接服务器…';
      try {
        const data = await session.guestLogin(nameInput?.value?.trim() || '');
        net.connect(session.token);
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('连接超时')), 8000);
          const off = net.on('__connect', () => {
            clearTimeout(timer);
            off();
            resolve();
          });
          net.on('__error', (err) => {
            clearTimeout(timer);
            reject(new Error(err.message || '连接失败'));
          });
        });
        session.hasCharacter = data.hasCharacter;
        layer.classList.remove('open');
        this.scene.start(data.hasCharacter ? 'World' : 'CharacterSelect');
      } catch (err) {
        status.textContent = err.message || '登录失败，请重试';
        startBtn.disabled = false;
      }
    };

    startBtn.addEventListener('click', start);
    nameInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') start();
    });
    nameInput?.focus();

    // 已有 token：自动续玩（token 失效时 guestLogin 会自动创建新游客）
    if (session.token) {
      start();
    }
  }
}
