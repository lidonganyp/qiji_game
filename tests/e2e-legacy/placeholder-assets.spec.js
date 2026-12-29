/**
 * 占位素材引用链回归
 * 覆盖：36 图 / 15 SVG / 19 音频 / 1 字体均可从开发服务器与构建产物加载（无 404）；
 * 文件扩展名与真实格式一致；占位字体可被浏览器加载；清单数量与去重。
 */
const { test, expect } = require('@playwright/test');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const REPO = path.resolve(__dirname, '..', '..');
const MANIFEST_PATH = path.join(REPO, 'docs', 'assets', 'placeholder-manifest.json');
const DIST = path.join(REPO, 'apps', 'client-legacy', 'dist');
const LEDIST = path.join(REPO, 'apps', 'client-legacy', 'assets');
const PORT = 3105;
const BASE = `http://127.0.0.1:${PORT}`;
const SECRET = 'test-secret-for-placeholder-spec';

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8'));
const allAssets = [
  ...manifest.images.map(a => ({ ...a, kind: 'image' })),
  ...manifest.svgs.map(a => ({ ...a, kind: 'svg' })),
  ...manifest.audio.map(a => ({ ...a, kind: 'audio' })),
  ...manifest.fonts.map(a => ({ ...a, kind: 'font' })),
];

let proc;
let tmpDir;

async function waitForServer(timeoutMs = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const resp = await fetch(`${BASE}/api/leaderboard`);
      if (resp.status === 401) return;
    } catch (e) {
      // 尚未监听
    }
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error('生产模式服务端未在超时内启动');
}

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    throw new Error('未找到 apps/client-legacy/dist，请先执行 npm run build:legacy');
  }
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qiji-placeholder-'));
  proc = spawn(process.execPath, ['server.js'], {
    cwd: REPO,
    env: {
      ...process.env,
      PORT: String(PORT),
      DB_PATH: path.join(tmpDir, 'test.db'),
      JWT_SECRET: SECRET,
      // 旧客户端回归：让服务端托管旧产物（新客户端产物默认优先）
      CLIENT_DIST: DIST,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  await waitForServer();
});

test.afterAll(async () => {
  if (proc) {
    proc.kill();
    await new Promise(r => setTimeout(r, 500));
  }
  if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('清单数量与路径唯一性符合预期（图片 ≥36 且覆盖新增类别 / 15 SVG / 19 音频 / 1 字体）', async () => {
  expect(manifest.placeholder).toBe(true);
  // 原有 36 张占位图保留；本轮新增怪物/BOSS/装备/道具/技能/宠物/翅膀/坐骑占位图
  expect(manifest.images.length).toBeGreaterThanOrEqual(36);
  expect(manifest.svgs.length).toBe(15);
  expect(manifest.audio.length).toBe(19);
  expect(manifest.fonts.length).toBe(1);

  // 新增类别必须都在清单里
  const dirs = new Set(manifest.images.map(a => path.posix.dirname(a.path)));
  [
    'images/monsters',
    'images/bosses',
    'images/items/equip',
    'images/pets',
    'images/wings',
    'images/mounts',
  ].forEach(d => expect(dirs.has(d), `清单缺少 ${d}`).toBe(true));

  const paths = allAssets.map(a => a.path);
  expect(new Set(paths).size).toBe(paths.length);
  allAssets.forEach(a => expect(a.placeholder).toBe(true));
});

test('开发服务器（vite publicDir）可加载全部占位素材，无 404', async ({ request, baseURL }) => {
  for (const a of allAssets) {
    const url = `${baseURL}/${a.path}`;
    const resp = await request.get(url);
    expect(resp.status(), `${a.kind} 404: ${url}`).toBe(200);
    expect((await resp.body()).length, `空文件: ${url}`).toBeGreaterThan(0);
  }
});

test('文件扩展名与真实格式一致（PNG/WebP/MP3/AAC/TTF）', async () => {
  for (const a of manifest.images) {
    const buf = fs.readFileSync(path.join(LEDIST, a.path));
    if (a.format === 'png') {
      expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    } else {
      // RIFF....WEBP
      expect(buf.subarray(0, 4).toString('ascii')).toBe('RIFF');
      expect(buf.subarray(8, 12).toString('ascii')).toBe('WEBP');
    }
  }
  for (const a of manifest.audio) {
    const buf = fs.readFileSync(path.join(LEDIST, a.path));
    if (a.format === 'mp3') {
      const isId3 = buf.subarray(0, 3).toString('ascii') === 'ID3';
      const isFrame = buf[0] === 0xFF && (buf[1] & 0xE0) === 0xE0;
      expect(isId3 || isFrame, `${a.path} 不是 MP3`).toBe(true);
    } else {
      // ADTS syncword 0xFFF
      expect(buf[0]).toBe(0xFF);
      expect(buf[1] & 0xF0).toBe(0xF0);
    }
  }
  const fontBuf = fs.readFileSync(path.join(LEDIST, manifest.fonts[0].path));
  expect(fontBuf.subarray(0, 4).toString('hex')).toBe('00010000');
});

test('构建产物包含全部占位素材（同名路径）', async () => {
  for (const a of allAssets) {
    const file = path.join(DIST, a.path);
    expect(fs.existsSync(file), `构建产物缺失: ${a.path}`).toBe(true);
    expect(fs.statSync(file).size).toBeGreaterThan(0);
  }
});

test('生产模式（server.js 托管 dist）可加载全部占位素材，无 404', async () => {
  for (const a of allAssets) {
    const resp = await fetch(`${BASE}/${a.path}`);
    expect(resp.status, `生产模式 404: ${a.path}`).toBe(200);
    expect(Number(resp.headers.get('content-length') || 0) + (await resp.arrayBuffer()).byteLength)
      .toBeGreaterThan(0);
  }
});

test('占位字体被浏览器实际加载（@font-face 生效）', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    await document.fonts.load('32px "Xuantie Placeholder"', 'PLACEHOLDER');
    return {
      check: document.fonts.check('32px "Xuantie Placeholder"', 'PLACEHOLDER'),
      statuses: Array.from(document.fonts).map(f => ({ family: f.family, status: f.status })),
    };
  });
  expect(result.check).toBe(true);
  expect(result.statuses.some(f => f.family.includes('Xuantie Placeholder') && f.status === 'loaded')).toBe(true);
});
