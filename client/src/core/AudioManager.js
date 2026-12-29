/**
 * 音频管理器 - 播放 client/assets/audio 下的 sfx / bgm
 * 浏览器要求首次用户手势后才能发声，因此在第一次 pointerdown/keydown 时解锁。
 */
import { AUDIO_PATHS } from '../config/placeholderAssets.js';

const MUTE_KEY = 'xuantie_mute';

export class AudioManager {
  constructor() {
    this._muted = localStorage.getItem(MUTE_KEY) === '1';
    this._unlocked = false;
    this._bgm = null;
    this._bgmKey = null;
    this._pendingBgm = null;
    this._sfx = new Map();

    const unlock = () => {
      if (this._unlocked) return;
      this._unlocked = true;
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      if (this._pendingBgm) {
        const key = this._pendingBgm;
        this._pendingBgm = null;
        this.playBgm(key);
      }
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }

  get muted() { return this._muted; }

  toggleMute() {
    this._muted = !this._muted;
    localStorage.setItem(MUTE_KEY, this._muted ? '1' : '0');
    if (this._muted) this.stopBgm();
    else if (this._bgmKey) this.playBgm(this._bgmKey);
    return this._muted;
  }

  /** 播放音效 */
  play(key, volume = 0.6) {
    if (this._muted || !this._unlocked) return;
    const url = AUDIO_PATHS[key];
    if (!url) return;
    try {
      let audio = this._sfx.get(key);
      if (!audio) {
        audio = new Audio(url);
        this._sfx.set(key, audio);
      }
      audio.currentTime = 0;
      audio.volume = volume;
      const p = audio.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {
      // 播放失败不影响游戏流程
    }
  }

  /** 播放循环背景音乐（同一首不重复切换） */
  playBgm(key, volume = 0.35) {
    if (this._bgmKey === key && this._bgm) return;
    this._bgmKey = key;
    if (this._muted) return;
    if (!this._unlocked) {
      this._pendingBgm = key;
      return;
    }
    const url = AUDIO_PATHS[key];
    if (!url) return;
    this.stopBgm(false);
    try {
      this._bgm = new Audio(url);
      this._bgm.loop = true;
      this._bgm.volume = volume;
      const p = this._bgm.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {
      this._bgm = null;
    }
  }

  stopBgm(clearKey = true) {
    if (this._bgm) {
      try { this._bgm.pause(); } catch (e) { /* ignore */ }
      this._bgm = null;
    }
    if (clearKey) this._bgmKey = null;
  }
}
