import Phaser from 'phaser';
import manifest from './assets/manifest.json';
import { NetClient } from './systems/NetClient.js';
import { session } from './core/session.js';
import { Hud } from './ui/hud.js';
import { makeDebugItem, buildDebugTestEquipment } from './ui/equipmentDebug.js';
import BootScene from './scenes/BootScene.js';
import PreloadScene from './scenes/PreloadScene.js';
import AuthScene from './scenes/AuthScene.js';
import CharacterSelectScene from './scenes/CharacterSelectScene.js';
import WorldScene from './scenes/WorldScene.js';
import UIScene from './scenes/UIScene.js';

const net = new NetClient();
const hud = new Hud({ net });

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-root',
  width: 1280,
  height: 720,
  backgroundColor: '#0a0a14',
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, PreloadScene, AuthScene, CharacterSelectScene, WorldScene, UIScene],
});

game.registry.set('manifest', manifest);
game.registry.set('net', net);
game.registry.set('hud', hud);
game.registry.set('session', session);

/** e2e / 调试钩子：只读状态 + 事件日志，不参与业务逻辑 */
window.__qiji = {
  game,
  net,
  hud,
  session,
  get world() { return game.scene.getScene('World'); },
  getStats() {
    const world = game.scene.getScene('World');
    return world?.selfSnapshot?.() || null;
  },
  getDamageLog() {
    return net.eventsOf('combat:damage');
  },
  getSnapshot() {
    const world = game.scene.getScene('World');
    return world?.snapshot?.() || null;
  },
  getRevealState() {
    const ui = game.scene.getScene('UIScene');
    return ui?.revealDebugState?.() || null;
  },
  /** 仅测试/验收入口：不落库、无用户可见淬炼系统 */
  debug: {
    makeItem(baseId, opts) {
      return makeDebugItem(baseId, opts);
    },
    grantRefineTestEquipment(opts = {}) {
      const items = buildDebugTestEquipment(opts);
      hud.debugInject(items);
      return items;
    },
    injectTestEquipment(items = []) {
      hud.debugInject(items);
      return hud.equipment.slice();
    },
  },
};

game.events.once('ready', () => {
  console.log('[qiji] client ready');
});
