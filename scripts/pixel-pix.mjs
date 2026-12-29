/**
 * 轻量像素绘制工具（纯 JS、无第三方依赖）：供原创装备图标、边框与特效生成使用。
 */
import zlib from 'node:zlib';

export function hex(h) {
  const s = h.replace('#', '');
  const n = parseInt(s, 16);
  if (s.length === 6) return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
  return [(n >> 24) & 255, (n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgba(r, g, b, a = 255) {
  return [Math.round(r), Math.round(g), Math.round(b), Math.round(a)];
}

export function mix(c1, c2, t) {
  return rgba(c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t, (c1[3] ?? 255) + ((c2[3] ?? 255) - (c1[3] ?? 255)) * t);
}

export function shade(c, factor) {
  return rgba(Math.min(255, c[0] * factor), Math.min(255, c[1] * factor), Math.min(255, c[2] * factor), c[3] ?? 255);
}

export function hash01(x, y, seed = 1337) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export const OL = hex('#14111D');

export class Pix {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.data = Buffer.alloc(w * h * 4, 0);
  }

  setPx(x, y, color, alphaMul = 1) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const a = Math.max(0, Math.min(1, ((color[3] ?? 255) / 255) * alphaMul));
    if (a <= 0) return;
    const i = (y * this.w + x) * 4;
    const d = this.data;
    const outA = a + (d[i + 3] / 255) * (1 - a);
    if (outA <= 0) return;
    d[i] = Math.round((color[0] * a + d[i] * (d[i + 3] / 255) * (1 - a)) / outA);
    d[i + 1] = Math.round((color[1] * a + d[i + 1] * (d[i + 3] / 255) * (1 - a)) / outA);
    d[i + 2] = Math.round((color[2] * a + d[i + 2] * (d[i + 3] / 255) * (1 - a)) / outA);
    d[i + 3] = Math.round(outA * 255);
  }

  clearPx(x, y) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    this.data[i] = this.data[i + 1] = this.data[i + 2] = this.data[i + 3] = 0;
  }

  rect(x, y, w, h, color, alphaMul = 1) {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.setPx(xx, yy, color, alphaMul);
    }
  }

  fillEllipse(cx, cy, rx, ry, color, alphaMul = 1) {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const dx = (x - cx) / Math.max(0.5, rx);
        const dy = (y - cy) / Math.max(0.5, ry);
        if (dx * dx + dy * dy <= 1) this.setPx(x, y, color, alphaMul);
      }
    }
  }

  ringEllipse(cx, cy, rx, ry, thickness, color, alphaMul = 1) {
    const irx = Math.max(0.3, rx - thickness);
    const iry = Math.max(0.3, ry - thickness);
    for (let y = Math.floor(cy - ry - 2); y <= Math.ceil(cy + ry + 2); y++) {
      for (let x = Math.floor(cx - rx - 2); x <= Math.ceil(cx + rx + 2); x++) {
        const dx = x - cx;
        const dy = y - cy;
        const outer = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1;
        const inner = (dx * dx) / (irx * irx) + (dy * dy) / (iry * iry) < 1;
        if (outer && !inner) this.setPx(x, y, color, alphaMul);
      }
    }
  }

  line(x0, y0, x1, y1, color, thickness = 1) {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    const r = (thickness - 1) / 2;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x0 + (x1 - x0) * t;
      const py = y0 + (y1 - y0) * t;
      for (let oy = -Math.ceil(r); oy <= Math.ceil(r); oy++) {
        for (let ox = -Math.ceil(r); ox <= Math.ceil(r); ox++) {
          if (Math.hypot(ox, oy) <= r + 0.35) this.setPx(px + ox, py + oy, color);
        }
      }
    }
  }

  poly(points, color, colorBottom = null) {
    const ys = points.map(p => p[1]);
    const minY = Math.floor(Math.min(...ys));
    const maxY = Math.ceil(Math.max(...ys));
    for (let y = minY; y <= maxY; y++) {
      const sy = y + 0.5;
      const xs = [];
      for (let i = 0; i < points.length; i++) {
        const [x1, y1] = points[i];
        const [x2, y2] = points[(i + 1) % points.length];
        if ((y1 <= sy && y2 > sy) || (y2 <= sy && y1 > sy)) {
          xs.push(x1 + ((sy - y1) * (x2 - x1)) / (y2 - y1));
        }
      }
      xs.sort((a, b) => a - b);
      const t = maxY > minY ? (sy - minY) / (maxY - minY) : 0;
      const c = colorBottom ? mix(color, colorBottom, t) : color;
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const xStart = Math.round(xs[k]);
        const xEnd = Math.round(xs[k + 1]) - 1;
        for (let x = xStart; x <= xEnd; x++) this.setPx(x, y, c);
      }
    }
  }

  polyStroke(points, color, thickness = 1, close = true) {
    for (let i = 0; i < points.length - 1; i++) {
      this.line(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1], color, thickness);
    }
    if (close && points.length > 2) {
      const last = points[points.length - 1];
      this.line(last[0], last[1], points[0][0], points[0][1], color, thickness);
    }
  }

  gem(cx, cy, rx, ry, baseHex, diamond = true) {
    const base = typeof baseHex === 'string' ? hex(baseHex) : baseHex;
    const pts = diamond
      ? [[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]]
      : [[cx - rx * 0.6, cy - ry], [cx + rx * 0.6, cy - ry], [cx + rx, cy - ry * 0.2], [cx, cy + ry], [cx - rx, cy - ry * 0.2]];
    const tmp = new Pix(this.w, this.h);
    tmp.poly(pts, base);
    if (diamond) {
      tmp.poly([[cx, cy - ry], [cx - rx, cy], [cx, cy]], mix(base, [255, 255, 255], 0.42));
      tmp.poly([[cx, cy - ry], [cx + rx, cy], [cx, cy]], base);
      tmp.poly([[cx - rx, cy], [cx, cy + ry], [cx, cy]], shade(base, 0.72));
      tmp.poly([[cx + rx, cy], [cx, cy + ry], [cx, cy]], shade(base, 0.52));
    } else {
      tmp.poly([[cx - rx * 0.6, cy - ry], [cx + rx * 0.2, cy - ry], [cx, cy], [cx - rx, cy - ry * 0.2]], mix(base, [255, 255, 255], 0.35));
      tmp.poly([[cx - rx, cy - ry * 0.2], [cx, cy + ry], [cx + rx, cy - ry * 0.2], [cx + rx * 0.2, cy]], shade(base, 0.68));
    }
    tmp.outline(OL);
    tmp.blitTo(this, 0, 0);
    this.setPx(Math.round(cx - rx * 0.3), Math.round(cy - ry * 0.4), [255, 255, 255, 240]);
  }

  star4(cx, cy, r, color, alphaMul = 1) {
    this.poly([[cx, cy - r], [cx + 1.2, cy - 1.2], [cx + r, cy], [cx + 1.2, cy + 1.2], [cx, cy + r], [cx - 1.2, cy + 1.2], [cx - r, cy], [cx - 1.2, cy - 1.2]], color);
    for (let y = -Math.ceil(r); y <= Math.ceil(r); y++) {
      for (let x = -Math.ceil(r); x <= Math.ceil(r); x++) {
        if (Math.abs(x) + Math.abs(y) <= r * 0.45) this.setPx(cx + x, cy + y, color, alphaMul);
      }
    }
  }

  outline(color = OL, diagonal = true) {
    const src = Buffer.from(this.data);
    const dirs = diagonal
      ? [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]
      : [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const i = (y * this.w + x) * 4;
        if (src[i + 3] > 20) continue;
        for (const [dx, dy] of dirs) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= this.w || ny >= this.h) continue;
          if (src[(ny * this.w + nx) * 4 + 3] > 40) {
            this.data[i] = color[0];
            this.data[i + 1] = color[1];
            this.data[i + 2] = color[2];
            this.data[i + 3] = 255;
            break;
          }
        }
      }
    }
  }

  blitTo(dst, ox, oy, alphaMul = 1) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const i = (y * this.w + x) * 4;
        if (this.data[i + 3] === 0) continue;
        dst.setPx(ox + x, oy + y, [this.data[i], this.data[i + 1], this.data[i + 2], this.data[i + 3]], alphaMul);
      }
    }
  }

  blitScaled(dst, ox, oy, scale, nearest = true) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const i = (y * this.w + x) * 4;
        if (this.data[i + 3] === 0) continue;
        const c = [this.data[i], this.data[i + 1], this.data[i + 2], this.data[i + 3]];
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) dst.setPx(ox + x * scale + sx, oy + y * scale + sy, c);
        }
      }
    }
    void nearest;
  }

  blitScaledAdd(dst, ox, oy, scale) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const i = (y * this.w + x) * 4;
        const a = this.data[i + 3] / 255;
        if (a <= 0) continue;
        const r = this.data[i] * a, g = this.data[i + 1] * a, b = this.data[i + 2] * a;
        for (let sy = 0; sy < scale; sy++) {
          const dy = Math.round(oy) + y * scale + sy;
          if (dy < 0 || dy >= dst.h) continue;
          for (let sx = 0; sx < scale; sx++) {
            const dx = Math.round(ox) + x * scale + sx;
            if (dx < 0 || dx >= dst.w) continue;
            const j = (dy * dst.w + dx) * 4;
            dst.data[j] = Math.min(255, Math.round(dst.data[j] + r));
            dst.data[j + 1] = Math.min(255, Math.round(dst.data[j + 1] + g));
            dst.data[j + 2] = Math.min(255, Math.round(dst.data[j + 2] + b));
            dst.data[j + 3] = 255;
          }
        }
      }
    }
  }

  // 模拟 Phaser BlendModes.ADD 用于特效预览图
  blitAdd(dst, ox, oy, alphaMul = 1) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const i = (y * this.w + x) * 4;
        const a = (this.data[i + 3] / 255) * alphaMul;
        if (a <= 0) continue;
        const dx = Math.round(ox + x);
        const dy = Math.round(oy + y);
        if (dx < 0 || dy < 0 || dx >= dst.w || dy >= dst.h) continue;
        const j = (dy * dst.w + dx) * 4;
        dst.data[j] = Math.min(255, Math.round(dst.data[j] + this.data[i] * a));
        dst.data[j + 1] = Math.min(255, Math.round(dst.data[j + 1] + this.data[i + 1] * a));
        dst.data[j + 2] = Math.min(255, Math.round(dst.data[j + 2] + this.data[i + 2] * a));
        dst.data[j + 3] = 255;
      }
    }
  }

  text(str, x, y, color, scale = 1) {
    let cx = x;
    for (const ch of String(str).toUpperCase()) {
      const glyph = FONT_5X7[ch] || FONT_5X7['?'];
      for (let gy = 0; gy < 7; gy++) {
        for (let gx = 0; gx < 5; gx++) {
          if (glyph[gy][gx] === '1') {
            for (let sy = 0; sy < scale; sy++) {
              for (let sx = 0; sx < scale; sx++) this.setPx(cx + gx * scale + sx, y + gy * scale + sy, color);
            }
          }
        }
      }
      cx += 6 * scale;
    }
  }
}

export function part(w, h, drawFn, outlineColor = OL) {
  const p = new Pix(w, h);
  drawFn(p);
  if (outlineColor) p.outline(outlineColor);
  return p;
}

export function localRotate(ctx, cx, cy, angleDeg, fn) {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  fn({
    poly: (pts, c, cb) => ctx.poly(pts.map(([x, y]) => [cx + x * cos - y * sin, cy + x * sin + y * cos]), c, cb),
    line: (x0, y0, x1, y1, c, t = 1) => ctx.line(cx + x0 * cos - y0 * sin, cy + x0 * sin + y0 * cos, cx + x1 * cos - y1 * sin, cy + x1 * sin + y1 * cos, c, t),
    rect: (x, y, w, h, c) => {
      const corners = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([px, py]) => [cx + px * cos - py * sin, cy + px * sin + py * cos]);
      ctx.poly(corners, c);
    },
    ellipse: (x, y, rx, ry, c) => ctx.fillEllipse(cx + x * cos - y * sin, cy + x * sin + y * cos, rx, ry, c),
  });
}

const FONT_5X7 = {
  ' ': ['00000','00000','00000','00000','00000','00000','00000'],
  A: ['01110','10001','10001','11111','10001','10001','10001'],
  B: ['11110','10001','10001','11110','10001','10001','11110'],
  C: ['01111','10000','10000','10000','10000','10000','01111'],
  D: ['11110','10001','10001','10001','10001','10001','11110'],
  E: ['11111','10000','10000','11110','10000','10000','11111'],
  F: ['11111','10000','10000','11110','10000','10000','10000'],
  G: ['01111','10000','10000','10111','10001','10001','01111'],
  H: ['10001','10001','10001','11111','10001','10001','10001'],
  I: ['11111','00100','00100','00100','00100','00100','11111'],
  J: ['00111','00010','00010','00010','10010','10010','01100'],
  K: ['10001','10010','10100','11000','10100','10010','10001'],
  L: ['10000','10000','10000','10000','10000','10000','11111'],
  M: ['10001','11011','10101','10101','10001','10001','10001'],
  N: ['10001','11001','10101','10011','10001','10001','10001'],
  O: ['01110','10001','10001','10001','10001','10001','01110'],
  P: ['11110','10001','10001','11110','10000','10000','10000'],
  Q: ['01110','10001','10001','10001','10101','10010','01101'],
  R: ['11110','10001','10001','11110','10100','10010','10001'],
  S: ['01111','10000','10000','01110','00001','00001','11110'],
  T: ['11111','00100','00100','00100','00100','00100','00100'],
  U: ['10001','10001','10001','10001','10001','10001','01110'],
  V: ['10001','10001','10001','10001','10001','01010','00100'],
  W: ['10001','10001','10001','10101','10101','10101','01010'],
  X: ['10001','10001','01010','00100','01010','10001','10001'],
  Y: ['10001','10001','01010','00100','00100','00100','00100'],
  Z: ['11111','00001','00010','00100','01000','10000','11111'],
  '0': ['01110','10001','10011','10101','11001','10001','01110'],
  '1': ['00100','01100','00100','00100','00100','00100','01110'],
  '2': ['01110','10001','00001','00010','00100','01000','11111'],
  '3': ['11110','00001','00001','01110','00001','00001','11110'],
  '4': ['00010','00110','01010','10010','11111','00010','00010'],
  '5': ['11111','10000','10000','11110','00001','00001','11110'],
  '6': ['01110','10000','10000','11110','10001','10001','01110'],
  '7': ['11111','00001','00010','00100','01000','01000','01000'],
  '8': ['01110','10001','10001','01110','10001','10001','01110'],
  '9': ['01110','10001','10001','01111','00001','00001','01110'],
  '_': ['00000','00000','00000','00000','00000','00000','11111'],
  '-': ['00000','00000','00000','11111','00000','00000','00000'],
  '.': ['00000','00000','00000','00000','00000','01100','01100'],
  ',': ['00000','00000','00000','00000','00110','00100','01000'],
  '@': ['01110','10001','10000','10111','10101','10111','01110'],
  ':': ['00000','01100','01100','00000','01100','01100','00000'],
  '/': ['00001','00010','00010','00100','01000','01000','10000'],
  '+': ['00000','00100','00100','11111','00100','00100','00000'],
  '#': ['01010','11111','01010','01010','11111','01010','00000'],
  '(': ['00010','00100','01000','01000','01000','00100','00010'],
  ')': ['01000','00100','00010','00010','00010','00100','01000'],
  '?': ['01110','10001','00001','00110','00100','00000','00100'],
};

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

export function encodePng(width, height, rgbaData) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgbaData.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, 'ascii');
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
