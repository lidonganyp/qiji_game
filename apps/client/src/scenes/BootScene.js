import Phaser from 'phaser';
import manifest from '../assets/manifest.json';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    // 只做 manifest 索引与全局动画注册，不加载素材（素材在 Preload）
    this.registry.set('manifest', manifest);
    this.scene.start('Preload');
  }
}
