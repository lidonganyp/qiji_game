/**
 * 资源加载器 - 加载和缓存图片资源
 * 使用PixiJS的Texture系统管理图片
 */
import { Texture, Sprite, Container } from 'pixi.js';

export class AssetLoader {
  constructor() {
    this._cache = new Map(); // path -> Texture
    this._loading = new Map(); // path -> Promise
  }

  /**
   * 预加载图片列表
   * @param {string[]} paths - 图片路径数组
   * @param {Function} onProgress - 进度回调 (loaded, total)
   */
  async preload(paths, onProgress) {
    let loaded = 0;
    const total = paths.length;

    const promises = paths.map(async (path) => {
      try {
        await this.loadTexture(path);
      } catch (e) {
        console.warn(`[AssetLoader] Failed to load: ${path}`, e.message);
      }
      loaded++;
      if (onProgress) onProgress(loaded, total);
    });

    await Promise.all(promises);
  }

  /**
   * 加载单张图片为Texture
   * @param {string} path - 图片路径
   * @returns {Promise<Texture>}
   */
  async loadTexture(path) {
    // 已缓存
    if (this._cache.has(path)) {
      return this._cache.get(path);
    }

    // 正在加载
    if (this._loading.has(path)) {
      return this._loading.get(path);
    }

    // 开始加载
    const promise = new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        try {
          const texture = Texture.from(img);
          this._cache.set(path, texture);
          this._loading.delete(path);
          resolve(texture);
        } catch (e) {
          this._loading.delete(path);
          reject(e);
        }
      };

      img.onerror = (e) => {
        this._loading.delete(path);
        reject(new Error(`Failed to load image: ${path}`));
      };

      img.src = path;
    });

    this._loading.set(path, promise);
    return promise;
  }

  /**
   * 获取已缓存的Texture（同步）
   * @param {string} path - 图片路径
   * @returns {Texture|null}
   */
  getTexture(path) {
    return this._cache.get(path) || null;
  }

  /**
   * 创建Sprite
   * @param {string} path - 图片路径
   * @param {object} options - Sprite选项 {width, height, anchor}
   * @returns {Promise<Sprite>}
   */
  async createSprite(path, options = {}) {
    const texture = await this.loadTexture(path);
    const sprite = new Sprite(texture);

    if (options.width) sprite.width = options.width;
    if (options.height) sprite.height = options.height;
    if (options.anchor) sprite.anchor.set(options.anchor.x, options.anchor?.y || 0.5);

    return sprite;
  }

  /**
   * 创建带图片的Container
   * @param {string} path - 图片路径
   * @param {number} width - 宽度
   * @param {number} height - 高度
   * @returns {Promise<Container>}
   */
  async createImageContainer(path, width, height) {
    const container = new Container();
    try {
      const texture = await this.loadTexture(path);
      const sprite = new Sprite(texture);
      sprite.width = width;
      sprite.height = height;
      container.addChild(sprite);
    } catch (e) {
      // 加载失败时显示占位
      console.warn(`[AssetLoader] Image load failed: ${path}`);
    }
    return container;
  }

  /**
   * 检查图片是否已缓存
   * @param {string} path
   * @returns {boolean}
   */
  isLoaded(path) {
    return this._cache.has(path);
  }

  /**
   * 清除缓存
   */
  clear() {
    this._cache.forEach(texture => {
      if (texture && !texture.destroyed) {
        texture.destroy(true);
      }
    });
    this._cache.clear();
    this._loading.clear();
  }
}

// 全局单例
export const assetLoader = new AssetLoader();
