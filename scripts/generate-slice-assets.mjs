/**
 * 切片占位素材生成器（无第三方依赖）：
 * 1. 角色/怪物 4 方向精灵表（48×64，BOSS 96×128），帧数与 manifest 规格一致；
 * 2. Phaser 3 JSON Hash 图集 + PNG（自写 PNG 编码，zlib 压缩）；
 * 3. 32×32 瓦片图集；
 * 4. Tiled 地图 map_brave_forest.json（ground/overlay/collision/spawn 四层）；
 * 5. apps/client/src/assets/manifest.json（唯一素材入口，代码不硬编码帧尺寸/帧数）。
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { E_POOL, EQUIP_SETS, EQUIP_SLOTS } from '../packages/shared/src/config/data.js';
import { Pix } from './pixel-pix.mjs';
import { buildWeaponIcons } from './icon-weapons.mjs';
import { buildArmorIcons } from './icon-armor.mjs';
import { buildHelmetIcons } from './icon-helmets.mjs';
import { buildJewelryIcons } from './icon-jewelry.mjs';
import { buildGloveIcons } from './icon-gloves.mjs';
import { buildBootIcons } from './icon-boots.mjs';
import { buildLeggingIcons } from './icon-leggings.mjs';
import {
  buildSlotEmptyIcons, buildQualityAndCardFrames, buildBadgeAndSetIcons, buildP0Preview,
} from './equipment-ui-extras.mjs';
import {
  buildFxStaticFrames, buildBurstGoldSheet, buildSetRingSheet, buildFxPreview,
} from './fx-assets.mjs';

const ASSET_LICENSE = 'CC0（内部原创程序生成）';
const ASSET_AUTHOR = '素材生成（qiji）';
const ASSET_SCRIPT_SOURCE = 'scripts/generate-slice-assets.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sharedMapDir = path.join(root, 'packages', 'shared', 'assets', 'maps');
const publicDir = path.join(root, 'apps', 'client', 'public', 'assets');
const atlasDir = path.join(publicDir, 'atlas');
const mapPublicDir = path.join(publicDir, 'maps');
const manifestPath = path.join(root, 'apps', 'client', 'src', 'assets', 'manifest.json');

fs.mkdirSync(atlasDir, { recursive: true });
fs.mkdirSync(mapPublicDir, { recursive: true });
fs.mkdirSync(sharedMapDir, { recursive: true });

/* ============================== PNG 编码 ============================== */

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ============================== 画布 ============================== */

class Canvas {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.data = Buffer.alloc(w * h * 4);
  }

  blend(x, y, [r, g, b, a = 255]) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || a <= 0) return;
    const i = (y * this.w + x) * 4;
    const src = a / 255;
    const dstA = this.data[i + 3] / 255;
    const outA = src + dstA * (1 - src);
    if (outA <= 0) return;
    this.data[i] = Math.round((r * src + this.data[i] * dstA * (1 - src)) / outA);
    this.data[i + 1] = Math.round((g * src + this.data[i + 1] * dstA * (1 - src)) / outA);
    this.data[i + 2] = Math.round((b * src + this.data[i + 2] * dstA * (1 - src)) / outA);
    this.data[i + 3] = Math.round(outA * 255);
  }

  rect(x, y, w, h, color) {
    for (let yy = 0; yy < h; yy++) {
      for (let xx = 0; xx < w; xx++) this.blend(x + xx, y + yy, color);
    }
  }

  ellipse(cx, cy, rx, ry, color) {
    for (let y = -ry; y <= ry; y++) {
      for (let x = -rx; x <= rx; x++) {
        if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) this.blend(cx + x, cy + y, color);
      }
    }
  }

  line(x0, y0, x1, y1, color, thickness = 1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      const x = x0 + ((x1 - x0) * i) / steps;
      const y = y0 + ((y1 - y0) * i) / steps;
      for (let ox = 0; ox < thickness; ox++) {
        for (let oy = 0; oy < thickness; oy++) this.blend(x + ox, y + oy, color);
      }
    }
  }

  copyFrom(other, dx, dy) {
    for (let y = 0; y < other.h; y++) {
      for (let x = 0; x < other.w; x++) {
        const i = (y * other.w + x) * 4;
        if (other.data[i + 3] === 0) continue;
        this.blend(dx + x, dy + y, [other.data[i], other.data[i + 1], other.data[i + 2], other.data[i + 3]]);
      }
    }
  }
}

/* ============================== 随机 ============================== */

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = mulberry32(20261229);

/* ============================== 规格 ============================== */

const DIRS = ['down', 'left', 'right', 'up'];
const ANIMS = { idle: { frames: 4, fps: 6 }, walk: { frames: 6, fps: 10 }, attack: { frames: 4, fps: 12 }, hurt: { frames: 2, fps: 12 }, die: { frames: 5, fps: 8 } };
const STATES = Object.keys(ANIMS);
const TOTAL_FRAMES = STATES.reduce((sum, s) => sum + ANIMS[s].frames, 0) * DIRS.length;

const CLASSES = [
  { key: 'char_sword', classId: 'sword', color: [196, 92, 74], accent: [230, 220, 210], weapon: 'sword' },
  { key: 'char_mage', classId: 'mage', color: [104, 112, 220], accent: [150, 220, 255], weapon: 'staff' },
  { key: 'char_archer', classId: 'archer', color: [96, 176, 120], accent: [214, 236, 170], weapon: 'bow' },
  { key: 'char_hybrid', classId: 'hybrid', color: [178, 132, 216], accent: [255, 224, 140], weapon: 'blade' },
];

const MONSTERS = [
  { key: 'monster_wolf', type: '野狼', kind: 'beast', color: [122, 122, 138], accent: [220, 220, 230] },
  { key: 'monster_treant', type: '树精', kind: 'treant', color: [96, 128, 72], accent: [156, 196, 104] },
  { key: 'monster_spider', type: '毒蛛', kind: 'spider', color: [86, 62, 120], accent: [186, 96, 210] },
];

const BOSS = { key: 'boss_ancient_tree', kind: 'treant', color: [88, 112, 64], accent: [120, 190, 96], w: 96, h: 128 };

/* ============================== 角色绘制 ============================== */

const SKIN = [232, 196, 158];
const OUTLINE = [26, 22, 34, 255];

function drawShadow(cv, cx, baseline, rx, ry) {
  cv.ellipse(cx, baseline, rx, ry, [0, 0, 0, 70]);
}

function drawHumanoid(cv, { w, h, dir, state, frame, color, accent, weapon }) {
  const cx = Math.round(w / 2);
  const foot = h - 4;
  const bob = state === 'idle' ? [0, 1, 0, -1][frame % 4] : 0;
  const walkPhase = state === 'walk' ? Math.sin((frame / ANIMS.walk.frames) * Math.PI * 2) : 0;
  const attackPhase = state === 'attack' ? frame / (ANIMS.attack.frames - 1) : 0;
  const diePhase = state === 'die' ? frame / (ANIMS.die.frames - 1) : 0;
  const hurt = state === 'hurt';

  drawShadow(cv, cx, foot + 1, 9, 3);

  const baseY = Math.round(foot - 18 + bob + diePhase * 12);
  const bodyTop = baseY - 20;
  const bodyH = 20;
  const headCY = bodyTop - 7;

  const tint = hurt ? [Math.min(255, color[0] + 70), Math.max(0, color[1] - 30), Math.max(0, color[2] - 30)] : color;

  // 腿
  const legOffset = Math.round(walkPhase * 3);
  cv.rect(cx - 6, baseY, 4, 16, OUTLINE);
  cv.rect(cx + 2, baseY, 4, 16, OUTLINE);
  cv.rect(cx - 5, baseY + (state === 'walk' ? Math.max(0, legOffset) : 0), 2, 14, tint);
  cv.rect(cx + 3, baseY + (state === 'walk' ? Math.max(0, -legOffset) : 0), 2, 14, tint);

  // 身体
  cv.rect(cx - 8, bodyTop, 16, bodyH, OUTLINE);
  cv.rect(cx - 7, bodyTop + 1, 14, bodyH - 2, tint);
  cv.rect(cx - 3, bodyTop + 5, 6, 12, accent);

  // 头
  cv.ellipse(cx, headCY, 8, 8, OUTLINE);
  cv.ellipse(cx, headCY, 7, 7, SKIN);
  // 头发
  cv.rect(cx - 7, headCY - 8, 14, 5, [48, 36, 44]);

  // 眼睛（按朝向）
  const eye = [28, 24, 32];
  if (dir === 'down') {
    cv.rect(cx - 4, headCY - 1, 2, 2, eye);
    cv.rect(cx + 2, headCY - 1, 2, 2, eye);
  } else if (dir === 'left') {
    cv.rect(cx - 5, headCY - 1, 2, 2, eye);
  } else if (dir === 'right') {
    cv.rect(cx + 3, headCY - 1, 2, 2, eye);
  }

  // 手臂 + 武器
  const armY = bodyTop + 6;
  const swing = Math.round(walkPhase * 2);
  cv.rect(cx - 11, armY + (state === 'walk' ? swing : 0), 3, 12, OUTLINE);
  cv.rect(cx + 8, armY - (state === 'walk' ? swing : 0), 3, 12, OUTLINE);

  const weaponHand = { x: cx + 10, y: armY + 6 };
  if (state === 'attack') {
    weaponHand.x = cx + 12;
    weaponHand.y = armY + 2 - 4 * attackPhase;
  }
  if (dir === 'left') weaponHand.x = cx - 12;
  if (dir === 'up') weaponHand.y -= 6;
  if (dir === 'down') weaponHand.y += 2;

  if (weapon === 'sword' || weapon === 'blade') {
    cv.line(weaponHand.x, weaponHand.y, weaponHand.x + (dir === 'left' ? -12 : 12), weaponHand.y - 14, [210, 214, 226], 2);
  } else if (weapon === 'staff') {
    cv.line(weaponHand.x, weaponHand.y + 6, weaponHand.x + (dir === 'left' ? -3 : 3), weaponHand.y - 16, [126, 96, 62], 2);
    cv.ellipse(weaponHand.x + (dir === 'left' ? -3 : 3), weaponHand.y - 18, 3, 3, accent);
  } else if (weapon === 'bow') {
    cv.line(weaponHand.x, weaponHand.y - 8, weaponHand.x + (dir === 'left' ? -6 : 6), weaponHand.y + 6, [156, 120, 74], 2);
  }

  if (diePhase > 0) {
    // 死亡：整体压扁并淡出
    const fade = 1 - diePhase * 0.55;
    for (let y = 0; y < cv.h; y++) {
      for (let x = 0; x < cv.w; x++) {
        const i = (y * cv.w + x) * 4;
        if (cv.data[i + 3] === 0) continue;
        const srcY = Math.min(cv.h - 1, Math.round(foot - (foot - y) * (1 - diePhase * 0.5)));
        if (srcY !== y) {
          const j = (srcY * cv.w + x) * 4;
          cv.data[j] = cv.data[i];
          cv.data[j + 1] = cv.data[i + 1];
          cv.data[j + 2] = cv.data[i + 2];
          cv.data[j + 3] = Math.round(cv.data[i + 3] * fade);
          cv.data[i + 3] = 0;
        } else {
          cv.data[i + 3] = Math.round(cv.data[i + 3] * fade);
        }
      }
    }
  }
}

function drawBeast(cv, { w, h, dir, state, frame, color, accent }) {
  const foot = h - 6;
  const cx = w / 2;
  const walkPhase = state === 'walk' ? Math.sin((frame / ANIMS.walk.frames) * Math.PI * 2) : 0;
  const diePhase = state === 'die' ? frame / (ANIMS.die.frames - 1) : 0;
  drawShadow(cv, cx, foot + 1, 14, 3);
  const bodyY = Math.round(foot - 18 - diePhase * 8);
  const tint = state === 'hurt' ? [220, 138, 130] : color;

  // 腿
  for (let i = 0; i < 4; i++) {
    const lx = cx - 12 + i * 8;
    const off = state === 'walk' ? Math.round(Math.sin(walkPhase + i) * 2) : 0;
    cv.rect(lx, bodyY + 8 + off, 3, 10, [58, 52, 66]);
  }
  // 身体
  cv.ellipse(cx, bodyY + 4, 16, 9, OUTLINE);
  cv.ellipse(cx, bodyY + 4, 15, 8, tint);
  // 头
  const headX = dir === 'left' ? cx - 16 : dir === 'right' ? cx + 16 : cx;
  const headY = dir === 'up' ? bodyY - 4 : bodyY - 2;
  cv.ellipse(headX, headY, 8, 7, OUTLINE);
  cv.ellipse(headX, headY, 7, 6, tint);
  // 耳朵/尾巴
  cv.rect(headX - 6, headY - 9, 3, 5, accent);
  cv.rect(headX + 3, headY - 9, 3, 5, accent);
  cv.line(cx - 15, bodyY, cx - 22, bodyY - 8, accent, 2);
  if (dir !== 'up') {
    cv.rect(headX - 4 + (dir === 'left' ? -1 : 0), headY - 1, 2, 2, [240, 84, 72]);
    cv.rect(headX + 3 + (dir === 'right' ? 1 : 0), headY - 1, 2, 2, [240, 84, 72]);
  }
}

function drawTreant(cv, opts) {
  const { w, h, dir, state, frame, color, accent } = opts;
  const scale = w > 64 ? 2 : 1;
  const foot = h - 6;
  const cx = w / 2;
  const walkPhase = state === 'walk' ? Math.sin((frame / ANIMS.walk.frames) * Math.PI * 2) : 0;
  const diePhase = state === 'die' ? frame / (ANIMS.die.frames - 1) : 0;
  drawShadow(cv, cx, foot + 1, 14 * scale, 3 * scale);
  const trunkH = (30 + walkPhase * scale) * scale - diePhase * 10 * scale;
  const trunkTop = foot - trunkH;
  const tint = state === 'hurt' ? [210, 150, 120] : color;

  cv.rect(cx - 7 * scale, trunkTop, 14 * scale, trunkH, OUTLINE);
  cv.rect(cx - 6 * scale, trunkTop + scale, 12 * scale, trunkH - 2 * scale, tint);
  // 树冠
  cv.ellipse(cx, trunkTop - 4 * scale, 17 * scale, 13 * scale, OUTLINE);
  cv.ellipse(cx, trunkTop - 4 * scale, 15 * scale, 11 * scale, accent);
  // 根/脚
  cv.rect(cx - 12 * scale, foot - 4 * scale, 6 * scale, 4 * scale, tint);
  cv.rect(cx + 6 * scale, foot - 4 * scale, 6 * scale, 4 * scale, tint);
  // 眼睛
  if (dir !== 'up') {
    const eyeY = trunkTop + 8 * scale;
    const shift = dir === 'left' ? -2 * scale : dir === 'right' ? 2 * scale : 0;
    cv.rect(cx - 4 * scale + shift, eyeY, 3 * scale, 3 * scale, [250, 226, 96]);
    cv.rect(cx + 2 * scale + shift, eyeY, 3 * scale, 3 * scale, [250, 226, 96]);
  }
  // 树枝手臂
  const armLen = (state === 'attack' ? 22 : 14) * scale;
  cv.line(cx - 7 * scale, trunkTop + 12 * scale, cx - armLen, trunkTop + 6 * scale, tint, scale);
  cv.line(cx + 7 * scale, trunkTop + 12 * scale, cx + armLen, trunkTop + 6 * scale, tint, scale);
}

function drawSpider(cv, { w, h, dir, frame, state, color, accent }) {
  const foot = h - 6;
  const cx = w / 2;
  const cy = foot - 14;
  const walkPhase = state === 'walk' ? Math.sin((frame / ANIMS.walk.frames) * Math.PI * 2) : 0;
  const diePhase = state === 'die' ? frame / (ANIMS.die.frames - 1) : 0;
  drawShadow(cv, cx, foot + 1, 12, 3);
  const tint = state === 'hurt' ? [200, 120, 140] : color;
  const bodyY = cy - diePhase * 6;

  for (let i = 0; i < 4; i++) {
    const y = bodyY - 4 + i * 4;
    const sw = walkPhase * 2;
    cv.line(cx - 4, y, cx - 16, y - 6 + sw + i, [70, 50, 90], 1);
    cv.line(cx + 4, y, cx + 16, y - 6 - sw + i, [70, 50, 90], 1);
  }
  cv.ellipse(cx, bodyY, 10, 8, OUTLINE);
  cv.ellipse(cx, bodyY, 9, 7, tint);
  const headY = bodyY + (dir === 'up' ? -8 : 8);
  cv.ellipse(cx, headY, 5, 4, OUTLINE);
  cv.ellipse(cx, headY, 4, 3, accent);
  if (dir !== 'up') {
    cv.rect(cx - 3, headY - 1, 2, 2, [255, 80, 80]);
    cv.rect(cx + 2, headY - 1, 2, 2, [255, 80, 80]);
  }
}

const DRAWERS = { humanoid: drawHumanoid, beast: drawBeast, treant: drawTreant, spider: drawSpider };

/** 生成一张实体图集（含 4 方向 × 全部动画） */
function buildEntityAtlas(entity, frameW, frameH, cols, drawer, extra = {}) {
  const rows = Math.ceil(TOTAL_FRAMES / cols);
  const sheetW = cols * frameW;
  const sheetH = rows * frameH;
  const sheet = new Canvas(sheetW, sheetH);
  const frames = {};
  let idx = 0;
  DIRS.forEach((dir) => {
    STATES.forEach((state) => {
      for (let f = 0; f < ANIMS[state].frames; f++) {
        const cell = new Canvas(frameW, frameH);
        drawer(cell, { w: frameW, h: frameH, dir, state, frame: f, ...extra });
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        sheet.copyFrom(cell, col * frameW, row * frameH);
        frames[`${entity}/${dir}/${state}_${f}`] = {
          frame: { x: col * frameW, y: row * frameH, w: frameW, h: frameH },
          rotated: false,
          trimmed: false,
          spriteSourceSize: { x: 0, y: 0, w: frameW, h: frameH },
          sourceSize: { w: frameW, h: frameH },
        };
        idx += 1;
      }
    });
  });
  return { sheet, sheetW, sheetH, frames };
}

function writeEntityAtlas(name, builder) {
  fs.writeFileSync(path.join(atlasDir, `${name}.png`), encodePng(builder.sheetW, builder.sheetH, builder.sheet.data));
  const json = {
    frames: builder.frames,
    meta: {
      app: 'qiji-placeholder-generator',
      version: '1.0',
      image: `${name}.png`,
      format: 'RGBA8888',
      size: { w: builder.sheetW, h: builder.sheetH },
      scale: '1',
    },
  };
  fs.writeFileSync(path.join(atlasDir, `${name}.json`), JSON.stringify(json, null, 2));
}

/* ============================== 瓦片 ============================== */

const TILE = 32;
const TILE_COUNT = 8;
const TILE_INDEX = { grassA: 0, grassB: 1, dirt: 2, stone: 3, water: 4, tree: 5, bush: 6, flower: 7 };

function buildTileset() {
  const cv = new Canvas(TILE * TILE_COUNT, TILE);
  const put = (index, draw) => {
    const base = new Canvas(TILE, TILE);
    draw(base);
    cv.copyFrom(base, index * TILE, 0);
  };
  const grass = (g1, g2) => put(TILE_INDEX.grassA, (base) => {
    base.rect(0, 0, TILE, TILE, g1);
    for (let i = 0; i < 40; i++) {
      const px = Math.floor(rnd() * TILE);
      const py = Math.floor(rnd() * TILE);
      base.rect(px, py, 1, 1, g2);
    }
  });
  grass([74, 116, 66], [92, 136, 78]);
  put(TILE_INDEX.grassB, (base) => {
    base.rect(0, 0, TILE, TILE, [70, 110, 64]);
    for (let i = 0; i < 55; i++) {
      base.rect(Math.floor(rnd() * TILE), Math.floor(rnd() * TILE), 1, 1, [86, 128, 72]);
    }
  });

  // 土路
  put(TILE_INDEX.dirt, (base) => {
    base.rect(0, 0, TILE, TILE, [126, 102, 74]);
    for (let i = 0; i < 30; i++) {
      base.rect(Math.floor(rnd() * TILE), Math.floor(rnd() * TILE), 1, 1, [104, 84, 62]);
    }
  });
  // 石地
  put(TILE_INDEX.stone, (base) => {
    base.rect(0, 0, TILE, TILE, [116, 116, 124]);
    base.rect(2, 2, 12, 10, [132, 132, 140]);
    base.rect(17, 14, 12, 13, [104, 104, 112]);
    base.rect(4, 20, 9, 8, [126, 126, 134]);
  });
  // 水
  put(TILE_INDEX.water, (base) => {
    base.rect(0, 0, TILE, TILE, [56, 108, 152]);
    for (let i = 0; i < 5; i++) base.rect(3, 4 + i * 6, 20, 1, [92, 148, 190]);
  });
  // 树冠（overlay 用，带透明）
  put(TILE_INDEX.tree, (base) => {
    base.ellipse(16, 14, 14, 12, [22, 52, 26]);
    base.ellipse(16, 14, 12, 10, [48, 96, 52]);
    base.ellipse(12, 10, 6, 5, [70, 128, 68]);
  });
  // 灌木
  put(TILE_INDEX.bush, (base) => {
    base.ellipse(16, 20, 11, 8, [26, 58, 30]);
    base.ellipse(16, 20, 9, 6, [58, 108, 58]);
  });
  // 花
  put(TILE_INDEX.flower, (base) => {
    [[8, 10], [22, 8], [14, 22], [24, 20]].forEach(([x, y]) => base.ellipse(x, y, 2, 2, [226, 206, 96]));
  });
  return cv;
}

const tilesetCanvas = buildTileset();
fs.writeFileSync(path.join(mapPublicDir, 'tiles.png'), encodePng(tilesetCanvas.w, tilesetCanvas.h, tilesetCanvas.data));

/* ============================== 地图 ============================== */

const MAP_W = 64;
const MAP_H = 48;

function buildMap() {
  const ground = new Array(MAP_W * MAP_H).fill(TILE_INDEX.grassA);
  const overlay = new Array(MAP_W * MAP_H).fill(0);
  const objects = [];
  const spawns = [];
  let objectId = 1;

  const idx = (tx, ty) => ty * MAP_W + tx;
  const isRoadH = (ty) => ty >= 22 && ty <= 25;
  const isRoadV = (tx) => tx >= 30 && tx <= 33;

  for (let ty = 0; ty < MAP_H; ty++) {
    for (let tx = 0; tx < MAP_W; tx++) {
      const r = rnd();
      let gid = r > 0.82 ? TILE_INDEX.grassB : TILE_INDEX.grassA;
      if (isRoadH(ty) || isRoadV(tx)) gid = TILE_INDEX.dirt;
      ground[idx(tx, ty)] = gid;
    }
  }

  // 水塘（左上）
  for (let ty = 6; ty <= 12; ty++) {
    for (let tx = 7; tx <= 15; tx++) {
      const edge = ty === 6 || ty === 12 || tx === 7 || tx === 15;
      ground[idx(tx, ty)] = TILE_INDEX.water;
      if (edge) {
        objects.push({ id: objectId++, x: tx * TILE, y: ty * TILE, width: TILE, height: TILE, name: 'water' });
      }
    }
  }
  // 水塘整体阻挡
  objects.push({ id: objectId++, x: 7 * TILE, y: 6 * TILE, width: 9 * TILE, height: 7 * TILE, name: 'water' });

  const blocked = new Set();
  const addBlock = (tx, ty) => blocked.add(`${tx},${ty}`);
  const isFree = (tx, ty) => {
    if (tx < 1 || ty < 1 || tx >= MAP_W - 1 || ty >= MAP_H - 1) return false;
    if (isRoadH(ty) || isRoadV(tx)) return false;
    if (tx >= 7 && tx <= 15 && ty >= 6 && ty <= 12) return false;
    return !blocked.has(`${tx},${ty}`);
  };

  // 树木（overlay + 碰撞）
  let trees = 0;
  let guard = 0;
  while (trees < 90 && guard < 4000) {
    guard += 1;
    const tx = 2 + Math.floor(rnd() * (MAP_W - 4));
    const ty = 2 + Math.floor(rnd() * (MAP_H - 4));
    if (!isFree(tx, ty)) continue;
    // 留出生点/刷怪点周边空地
    if (Math.abs(tx - 32) < 4 && Math.abs(ty - 30) < 4) continue;
    overlay[idx(tx, ty)] = TILE_INDEX.tree;
    objects.push({ id: objectId++, x: tx * TILE, y: ty * TILE, width: TILE, height: TILE, name: 'tree' });
    addBlock(tx, ty);
    trees += 1;
  }

  // 灌木（少量阻挡）
  let bushes = 0;
  guard = 0;
  while (bushes < 26 && guard < 2000) {
    guard += 1;
    const tx = 2 + Math.floor(rnd() * (MAP_W - 4));
    const ty = 2 + Math.floor(rnd() * (MAP_H - 4));
    if (!isFree(tx, ty)) continue;
    if (Math.abs(tx - 32) < 4 && Math.abs(ty - 30) < 4) continue;
    overlay[idx(tx, ty)] = TILE_INDEX.bush;
    objects.push({ id: objectId++, x: tx * TILE, y: ty * TILE, width: TILE, height: TILE, name: 'bush' });
    addBlock(tx, ty);
    bushes += 1;
  }

  // 花（纯装饰）
  for (let i = 0; i < 120; i++) {
    const tx = 1 + Math.floor(rnd() * (MAP_W - 2));
    const ty = 1 + Math.floor(rnd() * (MAP_H - 2));
    if (overlay[idx(tx, ty)] === 0 && ground[idx(tx, ty)] !== TILE_INDEX.dirt && ground[idx(tx, ty)] !== TILE_INDEX.water) {
      overlay[idx(tx, ty)] = TILE_INDEX.flower;
    }
  }

  // 出生点：十字路口中心空地
  spawns.push({ id: objectId++, name: 'player_spawn', x: 32 * TILE, y: 30 * TILE + 16, point: true });
  // 怪物刷新点：沿道路两侧均匀分布
  const monsterSpots = [
    [20, 20], [26, 20], [38, 20], [46, 20], [12, 28], [18, 28], [42, 32], [50, 28],
    [24, 34], [30, 36], [40, 36], [48, 36], [16, 16], [52, 16], [10, 34], [54, 34],
  ];
  monsterSpots.forEach(([tx, ty], i) => {
    spawns.push({ id: objectId++, name: `monster_${i + 1}`, x: tx * TILE + 16, y: ty * TILE + 16, point: true });
  });

  const map = {
    compressionlevel: -1,
    height: MAP_H,
    width: MAP_W,
    infinite: false,
    orientation: 'orthogonal',
    renderorder: 'right-down',
    tiledversion: '1.10.2',
    tileheight: TILE,
    tilewidth: TILE,
    type: 'map',
    version: '1.10',
    nextlayerid: 5,
    nextobjectid: objectId,
    layers: [
      {
        // Tiled gid = 图集索引 + firstgid(1)；0 表示空
        data: ground.map(v => v + 1), height: MAP_H, id: 1, name: 'ground', opacity: 1, type: 'tilelayer',
        visible: true, width: MAP_W, x: 0, y: 0,
      },
      {
        data: overlay.map(v => (v === 0 ? 0 : v + 1)), height: MAP_H, id: 2, name: 'overlay', opacity: 1, type: 'tilelayer',
        visible: true, width: MAP_W, x: 0, y: 0,
      },
      {
        draworder: 'topdown', id: 3, name: 'collision', opacity: 1, type: 'objectgroup',
        visible: true, x: 0, y: 0,
        objects: objects.map(o => ({ ...o, rotation: 0, type: '', visible: true })),
      },
      {
        draworder: 'topdown', id: 4, name: 'spawn', opacity: 1, type: 'objectgroup',
        visible: true, x: 0, y: 0,
        objects: spawns.map(s => ({ ...s, rotation: 0, type: '', visible: true })),
      },
    ],
    tilesets: [{
      columns: TILE_COUNT,
      firstgid: 1,
      image: 'tiles.png',
      imageheight: TILE,
      imagewidth: TILE * TILE_COUNT,
      margin: 0,
      name: 'tiles',
      spacing: 0,
      tilecount: TILE_COUNT,
      tileheight: TILE,
      tilewidth: TILE,
    }],
  };
  return map;
}

const mapJson = buildMap();
const mapFile = path.join(sharedMapDir, 'map_brave_forest.json');
fs.writeFileSync(mapFile, JSON.stringify(mapJson));
fs.copyFileSync(mapFile, path.join(mapPublicDir, 'map_brave_forest.json'));

/* ============================== UI 图标 ============================== */

function buildLegacySlotPixList() {
  const size = 32;
  const icons = ['weapon', 'armor', 'helmet', 'gloves', 'boots', 'leggings', 'ring', 'necklace', 'gold'];
  const colors = {
    weapon: [206, 214, 230], armor: [150, 170, 200], helmet: [190, 170, 120], gloves: [170, 130, 96],
    boots: [140, 110, 80], leggings: [150, 150, 160], ring: [230, 200, 110], necklace: [220, 160, 210],
    gold: [240, 200, 70],
  };
  return icons.map((name) => {
    const base = new Canvas(size, size);
    const c = [...colors[name], 255];
    const dark = [c[0] * 0.6, c[1] * 0.6, c[2] * 0.6, 255];
    base.rect(4, 4, 24, 24, [12, 12, 20, 140]);
    if (name === 'weapon') {
      base.line(9, 23, 23, 7, dark, 2);
      base.line(10, 22, 22, 8, c, 3);
      base.rect(7, 20, 6, 6, [120, 80, 60, 255]);
    } else if (name === 'ring') {
      base.ellipse(16, 18, 8, 8, dark);
      base.ellipse(16, 18, 6, 6, [12, 12, 20, 0]);
      base.rect(14, 6, 4, 4, c);
    } else if (name === 'necklace') {
      base.line(8, 8, 16, 22, dark, 2);
      base.line(24, 8, 16, 22, dark, 2);
      base.ellipse(16, 24, 4, 4, c);
    } else if (name === 'gold') {
      base.ellipse(16, 16, 9, 9, c);
      base.ellipse(16, 16, 5, 5, dark);
    } else {
      base.rect(7, 7, 18, 18, dark);
      base.rect(9, 9, 14, 10, c);
    }
    const pix = new Pix(size, size);
    pix.data.set(base.data);
    return { name, pix };
  });
}

/** 按高度降序做货架装箱（padding 2，不旋转、不裁剪），输出 Phaser JSON Hash 图集 */
function packAtlas(entries, maxWidth = 640, padding = 2) {
  const ordered = entries
    .map((e, i) => ({ ...e, order: i }))
    .sort((a, b) => b.pix.h - a.pix.h || a.order - b.order);
  const placements = [];
  let curX = 1, curY = 1, shelfH = 0, maxRight = 1, maxBottom = 1;
  for (const item of ordered) {
    const w = item.pix.w, h = item.pix.h;
    if (curX + w > maxWidth - 1) {
      curX = 1;
      curY += shelfH + padding;
      shelfH = 0;
    }
    placements.push({ name: item.name, pix: item.pix, x: curX, y: curY });
    curX += w + padding;
    shelfH = Math.max(shelfH, h);
    maxRight = Math.max(maxRight, curX);
    maxBottom = Math.max(maxBottom, curY + h + 1);
  }
  const sheetW = Math.ceil(maxRight / 4) * 4;
  const sheetH = Math.ceil(maxBottom / 4) * 4;
  if (sheetW > 2048 || sheetH > 2048) throw new Error(`图集超过 2048×2048 上限：${sheetW}×${sheetH}`);
  const sheet = new Pix(sheetW, sheetH);
  const frames = {};
  placements.forEach(({ name, pix, x, y }) => {
    pix.blitTo(sheet, x, y);
    frames[name] = {
      frame: { x, y, w: pix.w, h: pix.h },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: pix.w, h: pix.h },
      sourceSize: { w: pix.w, h: pix.h },
    };
  });
  return { sheet, frames, sheetW, sheetH, padding };
}

function collectEquipmentFrames() {
  const equipPix = {
    ...buildWeaponIcons(),
    ...buildArmorIcons(),
    ...buildHelmetIcons(),
    ...buildJewelryIcons(),
    ...buildGloveIcons(),
    ...buildBootIcons(),
    ...buildLeggingIcons(),
  };
  const missing = E_POOL.filter(e => !equipPix[e.baseId] || equipPix[e.baseId].w !== 32 || equipPix[e.baseId].h !== 32);
  if (missing.length) throw new Error(`装备图标缺失或尺寸非 32×32：${missing.map(e => e.baseId).join(', ')}`);
  return equipPix;
}

const legacySlots = buildLegacySlotPixList();
const equipPixMap = collectEquipmentFrames();
const p0Entries = [...legacySlots];
for (const item of E_POOL) p0Entries.push({ name: `equip/${item.baseId}`, pix: equipPixMap[item.baseId] });
const slotEmptyMap = buildSlotEmptyIcons();
for (const s of EQUIP_SLOTS) p0Entries.push({ name: `slot/${s}`, pix: slotEmptyMap[`slot/${s}`] });
const qualityCardFrames = buildQualityAndCardFrames();
for (const q of ['white', 'green', 'blue', 'purple', 'orange']) p0Entries.push({ name: `qframe/${q}`, pix: qualityCardFrames[`qframe/${q}`] });
p0Entries.push({ name: 'qframe/card', pix: qualityCardFrames['qframe/card'] });
const badgeSetMap = buildBadgeAndSetIcons();
p0Entries.push({ name: 'badge/excellent', pix: badgeSetMap['badge/excellent'] });
for (const setId of Object.keys(EQUIP_SETS)) p0Entries.push({ name: `set/${setId}`, pix: badgeSetMap[`set/${setId}`] });

// P1 静态特效帧（光柱、地面光环、星点粒子、常驻光环）合并进 ui_icons；动画用独立 64×64×6 精灵表
const fxStaticMap = buildFxStaticFrames();
Object.entries(fxStaticMap).forEach(([name, pix]) => p0Entries.push({ name, pix }));
const burstSheet = buildBurstGoldSheet();
const setRingSheet = buildSetRingSheet();
fs.writeFileSync(path.join(atlasDir, 'fx_burst_gold.png'), encodePng(64 * 6, 64, burstSheet.sheet.data));
fs.writeFileSync(path.join(atlasDir, 'fx_set_ring.png'), encodePng(64 * 6, 64, setRingSheet.sheet.data));

const packedUi = packAtlas(p0Entries, 640, 2);
fs.writeFileSync(path.join(atlasDir, 'ui_icons.png'), encodePng(packedUi.sheetW, packedUi.sheetH, packedUi.sheet.data));
fs.writeFileSync(path.join(atlasDir, 'ui_icons.json'), JSON.stringify({
  frames: packedUi.frames,
  meta: {
    app: 'qiji-original-assets', image: 'ui_icons.png', format: 'RGBA8888',
    size: { w: packedUi.sheetW, h: packedUi.sheetH }, scale: '1',
  },
}, null, 2));
const iconNames = legacySlots.map(e => e.name);

// P0 可视化审阅预览图（放在 src/assets/preview，不进运行时包）
const previewDir = path.join(root, 'apps', 'client', 'src', 'assets', 'preview');
fs.mkdirSync(previewDir, { recursive: true });
{
  const preview = buildP0Preview(Object.fromEntries(p0Entries.map(e => [e.name, e.pix])), Object.fromEntries(E_POOL.map(e => [e.baseId, `equip/${e.baseId}`])));
  fs.writeFileSync(path.join(previewDir, preview.name), encodePng(preview.canvas.w, preview.canvas.h, preview.canvas.data));
  const fxPreview = buildFxPreview(fxStaticMap, burstSheet.frames, setRingSheet.frames, equipPixMap);
  fs.writeFileSync(path.join(previewDir, fxPreview.name), encodePng(fxPreview.canvas.w, fxPreview.canvas.h, fxPreview.canvas.data));
}

/* ============================== 生成实体图集 ============================== */

CLASSES.forEach(c => {
  const builder = buildEntityAtlas(c.key, 48, 64, 8, drawHumanoid, {
    color: c.color, accent: c.accent, weapon: c.weapon,
  });
  writeEntityAtlas(c.key, builder);
});

MONSTERS.forEach(m => {
  const builder = buildEntityAtlas(m.key, 48, 64, 8, DRAWERS[m.kind], { color: m.color, accent: m.accent });
  writeEntityAtlas(m.key, builder);
});

{
  const builder = buildEntityAtlas(BOSS.key, BOSS.w, BOSS.h, 6, DRAWERS[BOSS.kind], {
    color: BOSS.color, accent: BOSS.accent,
  });
  writeEntityAtlas(BOSS.key, builder);
}

/* ============================== manifest ============================== */

const animsSpec = Object.fromEntries(STATES.map(s => [s, { frames: ANIMS[s].frames, fps: ANIMS[s].fps }]));
const entityEntry = (key, classId, frameW, frameH, collider) => ({
  key,
  atlas: `atlas/${key}.png`,
  data: `atlas/${key}.json`,
  frameW,
  frameH,
  directions: DIRS,
  anims: animsSpec,
  anchor: { x: frameW / 2, y: frameH - 4 },
  collider,
  license: 'CC0 / 内部程序生成占位',
  source: 'scripts/generate-slice-assets.mjs',
  ...(classId ? { classId } : {}),
});

const manifest = {
  version: 1,
  generatedAt: new Date().toISOString(),
  note: '唯一素材入口：代码只读本文件，换皮只换图集与 manifest，不改逻辑',
  tilemap: {
    key: 'map_brave_forest',
    map: 'maps/map_brave_forest.json',
    tilesetKey: 'tiles',
    tilesetImage: 'maps/tiles.png',
    tileW: TILE,
    tileH: TILE,
    layer: { ground: 'ground', overlay: 'overlay', collision: 'collision', spawn: 'spawn' },
  },
  tileset: { key: 'tiles', image: 'maps/tiles.png', tileW: TILE, tileH: TILE, columns: TILE_COUNT },
  characters: CLASSES.map(c => entityEntry(c.key, c.classId, 48, 64, { w: 20, h: 14 })),
  monsters: MONSTERS.map(m => ({ ...entityEntry(m.key, null, 48, 64, { w: 20, h: 14 }), monsterType: m.type })),
  bosses: [{ ...entityEntry(BOSS.key, null, BOSS.w, BOSS.h, { w: 40, h: 24 }), monsterType: '远古树精' }],
  ui: {
    icons: {
      key: 'ui_icons',
      atlas: 'atlas/ui_icons.png',
      data: 'atlas/ui_icons.json',
      frameW: 32,
      frameH: 32,
      padding: packedUi.padding,
      names: iconNames,
      frameCount: p0Entries.length,
      license: ASSET_LICENSE,
      source: ASSET_SCRIPT_SOURCE,
      author: ASSET_AUTHOR,
    },
    // 装备视觉映射：帧均打包在 ui_icons 图集中，帧名与 E_POOL.baseId 一一对应
    equipment: {
      atlasKey: 'ui_icons',
      baseIdToFrame: Object.fromEntries(E_POOL.map(e => [e.baseId, `equip/${e.baseId}`])),
      qualityFrames: Object.fromEntries(
        ['white', 'green', 'blue', 'purple', 'orange'].map(q => [q, `qframe/${q}`])
      ),
      qualityFrameSize: { w: 48, h: 48, slice: 12 },
      slotEmptyFrames: Object.fromEntries(EQUIP_SLOTS.map(s => [s, `slot/${s}`])),
      excellentTheme: {
        grade: 'excellent',
        badgeFrame: 'badge/excellent',
        badgeSize: 16,
        namePrefix: '卓越·',
        accentColor: '#44ff88',
      },
      setMeta: Object.fromEntries(Object.values(EQUIP_SETS).map(set => [
        set.id,
        {
          name: set.name,
          icon: set.icon,
          frame: `set/${set.id}`,
          badgeSize: 16,
          tiers: Object.keys(set.bonus).map(Number).sort((a, b) => a - b),
        },
      ])),
      cardFrame: 'qframe/card',
      cardFrameSlice: 18,
      license: ASSET_LICENSE,
      source: ASSET_SCRIPT_SOURCE,
      author: ASSET_AUTHOR,
    },
    fx: {
      atlasKey: 'ui_icons',
      blendMode: 'ADD',
      frameW: 64,
      frameH: 64,
      fps: 15,
      frames: {
        pillarBlue: 'fx/pillar_blue',
        pillarPurple: 'fx/pillar_purple',
        pillarOrange: 'fx/pillar_orange',
        ringBlue: 'fx/ring_blue',
        ringPurple: 'fx/ring_purple',
        ringOrange: 'fx/ring_orange',
        starParticle: 'fx/star_particle',
        sparkParticle: 'fx/spark_particle',
        setRingAura: 'fx/set_ring_aura',
      },
      dropFx: {
        blue:   { pillarFrame: 'fx/pillar_blue', ringFrame: 'fx/ring_blue', tint: '#5DA8FF' },
        purple: { pillarFrame: 'fx/pillar_purple', ringFrame: 'fx/ring_purple', tint: '#B46CFF' },
        orange: { pillarFrame: 'fx/pillar_orange', ringFrame: 'fx/ring_orange', tint: '#FFA63B' },
      },
      setRingTints: {
        bronze_valor: '#7CD9B8',
        steel_guard: '#C28CFF',
        dragon_wrath: '#FF9A3C',
        immortal_sovereign: '#FFE29A',
      },
      spritesheets: [
        {
          key: 'fx_burst_gold',
          url: 'atlas/fx_burst_gold.png',
          atlas: 'atlas/fx_burst_gold.png',
          frameW: 64,
          frameH: 64,
          frames: 6,
          fps: 15,
          frameRate: 15,
          repeat: 0,
          blendMode: 'ADD',
          animKey: 'fx_burst_gold',
          license: ASSET_LICENSE,
          source: ASSET_SCRIPT_SOURCE,
          author: ASSET_AUTHOR,
        },
        {
          key: 'fx_set_ring',
          url: 'atlas/fx_set_ring.png',
          atlas: 'atlas/fx_set_ring.png',
          frameW: 64,
          frameH: 64,
          frames: 6,
          fps: 15,
          frameRate: 15,
          repeat: 0,
          blendMode: 'ADD',
          animKey: 'fx_set_ring',
          license: ASSET_LICENSE,
          source: ASSET_SCRIPT_SOURCE,
          author: ASSET_AUTHOR,
        },
      ],
      license: ASSET_LICENSE,
      source: ASSET_SCRIPT_SOURCE,
      author: ASSET_AUTHOR,
    },
  },
  audio: [],
};

fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

console.log(`[assets] 角色 ${CLASSES.length} / 怪物 ${MONSTERS.length} / BOSS 1，每张 ${TOTAL_FRAMES} 帧`);
console.log(`[assets] 瓦片 ${TILE_COUNT} 个，地图 ${MAP_W}×${MAP_H} → ${path.relative(root, mapFile)}`);
console.log(`[assets] manifest → ${path.relative(root, manifestPath)}`);
