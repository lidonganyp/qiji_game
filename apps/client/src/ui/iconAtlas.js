import manifest from '../assets/manifest.json';

/** DOM 像素图标：从 ui_icons.json 读帧矩形，按整数倍放大并用 CSS background 定位（不跑粒子/Canvas） */
const imageUrl = `/assets/${manifest.ui.icons.atlas}`;
let frames = null;
let atlasW = 0;
let atlasH = 0;
const listeners = new Set();

export function setIconAtlasData(data) {
  if (!data?.frames) return;
  frames = data.frames;
  if (data.meta?.size?.w && data.meta?.size?.h) {
    atlasW = data.meta.size.w;
    atlasH = data.meta.size.h;
  } else {
    atlasW = 0;
    atlasH = 0;
    Object.values(frames).forEach((entry) => {
      const f = entry.frame || entry;
      atlasW = Math.max(atlasW, (f.x || 0) + (f.w || 0));
      atlasH = Math.max(atlasH, (f.y || 0) + (f.h || 0));
    });
  }
  listeners.forEach(fn => {
    try { fn(); } catch (err) { console.warn('[iconAtlas] 监听回调失败', err); }
  });
}

export function isIconAtlasReady() {
  return !!frames;
}

export function onIconAtlasReady(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

let loadPromise = null;

/** 直接拉取图集帧表兜底（不依赖 Phaser 缓存时序） */
export function loadIconAtlas() {
  if (frames) return Promise.resolve();
  if (!loadPromise) {
    loadPromise = fetch(`/assets/${manifest.ui.icons.data}`)
      .then(res => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setIconAtlasData(data);
        return data;
      })
      .catch((err) => {
        console.warn('[iconAtlas] 加载图集帧表失败', err);
        return null;
      });
  }
  return loadPromise;
}

// 模块加载即开始拉取，Auth/选职业期间完成；HUD 订阅 ready 后会重绘
loadIconAtlas();

export function frameRectOf(frameName) {
  if (!frames || !frameName) return null;
  const entry = frames[frameName];
  if (!entry) return null;
  const rect = entry.frame || entry;
  return { x: rect.x || 0, y: rect.y || 0, w: rect.w || 0, h: rect.h || 0 };
}

export function spriteStyle(frameName, scale = 2) {
  const rect = frameRectOf(frameName);
  if (!rect || !atlasW || !atlasH) return '';
  const s = Math.max(1, Math.round(scale));
  return [
    `background-image:url(${imageUrl})`,
    `background-repeat:no-repeat`,
    `background-position:-${rect.x * s}px -${rect.y * s}px`,
    `background-size:${atlasW * s}px ${atlasH * s}px`,
    `width:${rect.w * s}px`,
    `height:${rect.h * s}px`,
  ].join(';');
}

export function spriteHtml(frameName, { scale = 2, cls = '', attrs = '' } = {}) {
  if (!frameName) return '';
  const style = spriteStyle(frameName, scale);
  const rect = frameRectOf(frameName);
  const extra = style ? '' : ' icon-pending';
  const rectAttr = rect ? ` data-rect="${rect.x},${rect.y},${rect.w},${rect.h}"` : '';
  return `<span class="sprite-frame ${cls}${extra}" data-frame="${frameName}"${rectAttr}${attrs ? ` ${attrs}` : ''}${style ? ` style="${style}"` : ''}></span>`;
}
