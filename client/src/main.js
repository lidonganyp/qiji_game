/**
 * 玄铁战纪 - PixiJS 主入口
 */
import { Application } from 'pixi.js';
import { SceneManager } from './core/SceneManager.js';
import { GameState } from './core/GameState.js';
import { EventBus } from './core/EventBus.js';
import { SaveManager } from './core/SaveManager.js';
import { SocketManager } from './core/SocketManager.js';
import { AudioManager } from './core/AudioManager.js';
import { assetLoader } from './core/AssetLoader.js';
import { PRELOAD_LIST } from './config/assets.js';
import { LoginScene } from './scenes/LoginScene.js';
import { CreateCharScene } from './scenes/CreateCharScene.js';
import { MainScene } from './scenes/MainScene.js';
import { ForgeScene } from './scenes/ForgeScene.js';
import { BattleScene } from './scenes/BattleScene.js';
import { LootScene } from './scenes/LootScene.js';
import { EquipScene } from './scenes/EquipScene.js';
import { RefineScene } from './scenes/RefineScene.js';
import { BossScene } from './scenes/BossScene.js';
import { ShopScene } from './scenes/ShopScene.js';
import { SocialScene } from './scenes/SocialScene.js';
import { DailyScene } from './scenes/DailyScene.js';
import { AchievementScene } from './scenes/AchievementScene.js';
import { CompanionScene } from './scenes/CompanionScene.js';
import { RebirthScene } from './scenes/RebirthScene.js';
import { ChatScene } from './scenes/ChatScene.js';
import { SCREEN_W, SCREEN_H } from './config/constants.js';

/** 全局游戏实例 */
export const game = {
  app: null,
  scene: null,
  state: null,
  events: null,
  save: null,
  socket: null,
  audio: null,
  assets: assetLoader,
};

// 供 e2e 测试与调试读取状态（不影响业务逻辑）
if (typeof window !== 'undefined') window.game = game;

/** 更新加载进度 */
function setLoadProgress(pct, tip) {
  const bar = document.getElementById('loadBar');
  const tipEl = document.getElementById('loadTip');
  if (bar) bar.style.width = pct + '%';
  if (tipEl) tipEl.textContent = tip;
}

/** 隐藏加载画面 */
function hideLoading() {
  const el = document.getElementById('loading');
  if (el) {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 500);
  }
}

/** 注册所有场景 */
function registerScenes(scene) {
  scene.register('login', LoginScene);
  scene.register('createChar', CreateCharScene);
  scene.register('main', MainScene);
  scene.register('forge', ForgeScene);
  scene.register('battle', BattleScene);
  scene.register('loot', LootScene);
  scene.register('equip', EquipScene);
  scene.register('refine', RefineScene);
  scene.register('boss', BossScene);
  scene.register('shop', ShopScene);
  scene.register('social', SocialScene);
  scene.register('daily', DailyScene);
  scene.register('achievement', AchievementScene);
  scene.register('companion', CompanionScene);
  scene.register('rebirth', RebirthScene);
  scene.register('chat', ChatScene);
}

/** 主初始化 */
async function init() {
  setLoadProgress(10, '初始化引擎...');

  const app = new Application({
    width: SCREEN_W,
    height: SCREEN_H,
    backgroundColor: 0x0a0a1a,
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  });

  document.getElementById('app').appendChild(app.view);
  game.app = app;

  setLoadProgress(30, '初始化系统...');

  game.events = new EventBus();
  game.state = new GameState(game.events);
  game.save = new SaveManager(game.state, game.events);
  game.socket = new SocketManager(game.events);
  game.audio = new AudioManager();
  game.scene = new SceneManager(app);

  setLoadProgress(50, '注册场景...');
  registerScenes(game.scene);

  setLoadProgress(55, '加载素材...');
  try {
    await game.assets.preload(PRELOAD_LIST, (loaded, total) => {
      const pct = 55 + Math.floor((loaded / total) * 15);
      setLoadProgress(pct, `加载素材 ${loaded}/${total}...`);
    });
  } catch (e) {
    console.warn('[Init] Asset preload partial failure:', e);
  }

  setLoadProgress(70, '加载存档...');

  // 尝试恢复登录状态（必须先拉服务端存档，再允许自动存档）
  const token = localStorage.getItem('xuantie_token');
  let startScene = 'login';

  if (token) {
    try {
      const resp = await fetch('/api/profile', {
        headers: { Authorization: 'Bearer ' + token },
      });
      if (resp.ok) {
        const data = await resp.json();
        game.state.setUserId(data.user.id);
        game.state.setDisplayName(data.user.display_name);
        game.state.setAuthToken(token);
        game.socket.connect(token);

        const loaded = await game.save.loadServer();
        // 'error' 表示网络/服务端异常：不能进建角（会用空存档覆盖服务端数据），回登录页重试
        startScene = loaded === true ? 'main' : (loaded === 'error' ? 'login' : 'createChar');
      } else {
        // token 失效：清掉本地 token，回到登录页
        game.state.setAuthToken(null);
      }
    } catch (e) {
      // 网络异常：保留 token，回到登录页由玩家重试
      console.warn('[Init] 恢复登录失败：', e.message);
    }
  }

  setLoadProgress(90, '准备就绪...');

  await game.scene.goto(startScene);

  setLoadProgress(100, '');
  hideLoading();

  // 自动存档（每 10 秒；仅在存档已载入后执行，避免覆盖服务端存档）
  setInterval(() => {
    if (game.save.isReady()) {
      game.save.save();
    }
  }, 10000);

  // 真气与生命自然恢复（每秒，docs/02 §13.3；战斗中暂停回血）
  setInterval(() => {
    game.state.tickNaturalQi(1);
    game.state.tickNaturalHp(1);
  }, 1000);

  // 每日重置检查（每分钟）
  setInterval(() => {
    game.state.refreshDaily();
  }, 60000);
}

init().catch(console.error);
