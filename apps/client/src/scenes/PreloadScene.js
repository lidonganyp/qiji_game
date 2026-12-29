import Phaser from 'phaser';
import manifest from '../assets/manifest.json';

/** 帧尺寸/帧数一律来自 manifest，代码不硬编码（换皮只换图集与 manifest） */
export default class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload() {
    // manifest 内的路径均相对 public/assets
    this.load.setBaseURL('/assets/');
    const bar = document.getElementById('loading-bar');
    const text = document.getElementById('loading-text');
    this.load.on('progress', (value) => {
      if (bar) bar.style.width = `${Math.round(value * 100)}%`;
    });
    this.load.on('fileprogress', (file) => {
      if (text) text.textContent = `加载 ${file.key}`;
    });

    // 素材批次可能尚未补齐（如 ui.equipment 帧）：缺失时跳过，不阻断进入游戏
    this.load.on('loaderror', (file) => {
      console.warn(`[assets] 跳过缺失素材：${file?.key || file?.src || 'unknown'}`);
    });

    const entities = [...manifest.characters, ...manifest.monsters, ...manifest.bosses];
    entities.forEach(e => {
      this.load.atlas(e.key, e.atlas, e.data);
    });
    if (manifest.ui?.icons) {
      this.load.atlas(manifest.ui.icons.key, manifest.ui.icons.atlas, manifest.ui.icons.data);
    }
    // ui.equipment 目前只有帧名映射；若后续 manifest 提供装备图集则按需加载
    const equipmentUi = manifest.ui?.equipment;
    if (equipmentUi?.atlas && equipmentUi?.data) {
      this.load.atlas(equipmentUi.atlasKey || 'ui_equipment', equipmentUi.atlas, equipmentUi.data);
    }
    this.load.image(manifest.tileset.key, manifest.tileset.image);
    this.load.tilemapTiledJSON(manifest.tilemap.key, manifest.tilemap.map);
  }

  create() {
    const entities = [...manifest.characters, ...manifest.monsters, ...manifest.bosses];
    entities.forEach(e => {
      e.directions.forEach(dir => {
        Object.entries(e.anims).forEach(([state, spec]) => {
          const key = `${e.key}/${dir}/${state}`;
          if (this.anims.exists(key)) return;
          this.anims.create({
            key,
            frames: this.anims.generateFrameNames(e.key, {
              prefix: `${e.key}/${dir}/${state}_`,
              start: 0,
              end: spec.frames - 1,
            }),
            frameRate: spec.fps,
            repeat: state === 'idle' || state === 'walk' ? -1 : 0,
          });
        });
      });
    });
    document.getElementById('loading')?.classList.add('hidden');
    this.scene.start('Auth');
  }
}
