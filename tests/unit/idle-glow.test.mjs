import test from 'node:test';
import assert from 'node:assert/strict';
import { mountGlow } from '../../apps/client/src/idle/fx.js';

// 只记录 Canvas 绘图指令，验证各档参数、颜色和生命周期，不依赖 GPU 或屏幕截图。
function fixture(t, reduced = false) {
  const events = new Map(), frames = new Set();
  const listener = {
    addEventListener(name, fn) { events.set(name, fn); },
    removeEventListener(name, fn) { assert.equal(events.get(name), fn); events.delete(name); },
  };
  const media = { ...listener, matches: reduced };
  const doc = {
    ...listener, hidden: false,
    createElement() {
      const colors = [];
      const ctx = {
        createRadialGradient: () => ({ addColorStop: (_offset, color) => colors.push(color) }),
        fillRect() {},
      };
      return { colors, getContext: () => ctx };
    },
  };
  const win = {
    matchMedia: () => media,
    requestAnimationFrame(fn) { frames.add(fn); return fn; },
    cancelAnimationFrame(fn) { frames.delete(fn); },
  };
  const calls = [], selectors = new Set();
  let clears = 0;
  const context = {
    setTransform() {}, save() {}, restore() {}, translate() {}, rotate() {}, beginPath() {},
    moveTo() {}, quadraticCurveTo() {}, fill() {}, lineTo() {}, stroke() {},
    clearRect() { calls.length = 0; clears++; },
    drawImage(texture, ...coords) {
      assert.ok(coords.every(Number.isFinite));
      assert.ok(this.globalAlpha > 0 && this.globalAlpha <= 1);
      calls.push([texture.colors[1], this.globalAlpha, ...coords]);
    },
  };
  const canvas = { getContext: () => context, style: {}, closest: sel => selectors.has(sel) };
  globalThis.document = doc;
  globalThis.window = win;
  t.after(() => {
    delete globalThis.document;
    delete globalThis.window;
    assert.equal(events.size, 0);
    assert.equal(frames.size, 0);
  });
  function tick(time) {
    const pending = [...frames];
    frames.clear();
    for (const cb of pending) cb(time);
  }
  return { canvas, calls, events, tick, selectors, frames, doc, media, clears: () => clears };
}

const portraits = ['knight', 'ember', 'archer', 'mage'];
test('四种展示立绘的三个部位，强化和追加每一级均有独立绘图参数', t => {
  const { canvas, calls, frames } = fixture(t, true);
  for (const art of portraits) {
    for (let slot = 0; slot < 3; slot++) {
      const one = n => [0, 1, 2].map(i => i === slot ? n : 0);
      const signature = (lv, add) => {
        const release = mountGlow(canvas, art, one(lv), one(add));
        const rendered = JSON.stringify(calls);
        assert.equal(frames.size, 0);
        release();
        return rendered;
      };
      assert.equal(new Set(Array.from({ length: 16 }, (_, n) => signature(n, 0))).size, 16, art);
      assert.equal(new Set(Array.from({ length: 11 }, (_, n) => signature(0, n))).size, 11, art);
    }
  }
});

test('未穿戴不绘制追加光点，图鉴色相零与缺省值分别处理', t => {
  const { canvas, calls, selectors, frames } = fixture(t, true);
  const colors = hue => {
    const release = mountGlow(canvas, 'knight', [11, -1, -1], [0, 10, 10], [hue]);
    const used = new Set(calls.map(row => row[0]));
    release();
    return used;
  };
  assert.notDeepEqual(colors(0), colors(null));
  assert.notDeepEqual(colors(0), colors(120));
  selectors.add('.unarmed');
  selectors.add('.bare');
  for (const art of portraits) {
    const release = mountGlow(canvas, art, [15, null, 15], [10, 10, 10]);
    assert.equal(calls.length, 0);
    assert.equal(frames.size, 0);
    release();
  }
});

test('帧率上限、后台暂停、减弱动态与释放适用于每种光效', t => {
  const { canvas, calls, tick, events, doc, media, frames, clears } = fixture(t);
  for (const art of [...portraits, 'duel', 'boss', 'wolfboss', 'fireboss', 'deepice', 'deeplava']) {
    const release = mountGlow(canvas, art, [15,15,15], [10,10,10], [20,160,283]);
    const before = clears();
    for (let n = 0; n < 120; n++) {
      tick(n * 1000 / 120);
      assert.ok(calls.length > 0 && calls.length < 220);
    }
    assert.equal(clears() - before, 30);
    doc.hidden = true;
    events.get('visibilitychange')();
    assert.equal(calls.length, 0);
    assert.equal(frames.size, 0);
    doc.hidden = false;
    events.get('visibilitychange')();
    assert.equal(frames.size, 1);
    media.matches = true;
    events.get('change')();
    assert.equal(frames.size, 0);
    assert.equal(calls.length > 0, portraits.includes(art));
    media.matches = false;
    events.get('change')();
    assert.equal(frames.size, 1);
    release();
    assert.equal(calls.length, 0);
  }
});
