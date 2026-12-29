import Phaser from 'phaser';
import manifest from '../assets/manifest.json';
import { setIconAtlasData } from '../ui/iconAtlas.js';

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
      // DOM 图标复用同一图集：加载帧矩形 JSON，供 HUD 用 CSS background 定位
      if (manifest.ui.icons.data) this.load.json('ui_icons_meta', manifest.ui.icons.data);
    }
    // P1 特效精灵表（爆发 / 套装环）：帧尺寸、帧数、fps 全部来自 manifest
    const fx = manifest.ui?.fx;
    (fx?.spritesheets || []).forEach((sheet) => {
      this.load.spritesheet(sheet.key, sheet.url || sheet.atlas, {
        frameWidth: sheet.frameW,
        frameHeight: sheet.frameH,
        endFrame: Math.max(0, (sheet.frames || 1) - 1),
      });
    });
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

    // fx spritesheets 动画（ADD 混合在创建精灵时按 manifest 设置）
    const fx = manifest.ui?.fx;
    (fx?.spritesheets || []).forEach((sheet) => {
      const animKey = sheet.animKey || sheet.key;
      if (this.anims.exists(animKey)) return;
      this.anims.create({
        key: animKey,
        frames: this.anims.generateFrameNumbers(sheet.key, {
          start: 0,
          end: Math.max(0, (sheet.frames || 1) - 1),
        }),
        frameRate: sheet.fps || sheet.frameRate || fx.fps || 15,
        repeat: sheet.repeat ?? 0,
      });
    });

    const iconsMeta = this.cache.json.get('ui_icons_meta');
    if (iconsMeta) {
      setIconAtlasData(iconsMeta);
      this.registry.get('hud')?.onIconAtlasReady?.();
    }

    document.getElementById('loading')?.classList.add('hidden');
    this.scene.start('Auth');
  }
}
