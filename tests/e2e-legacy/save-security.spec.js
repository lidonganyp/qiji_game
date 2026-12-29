/**
 * 服务端存档安全回归（docs/10 D16）
 * 覆盖：伪造等级/战力/五维/掉落/经济被 400 拒绝；合法存档被接受且战力由服务端重算；
 * 排行榜必须鉴权；缺少 JWT_SECRET 时启动有明确提示。
 */
const { test, expect } = require('@playwright/test');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const REPO = path.resolve(__dirname, '..', '..');
const PORT = 3101;
const BASE = `http://127.0.0.1:${PORT}`;
const SECRET = 'test-secret-for-save-security-spec';

let proc;
let tmpDir;
let token;

const CLASS_BASE = {
  sword: { attrs: { str: 25, int: 8, agi: 10, vit: 18, spi: 12 }, hp: 360, qi: 120,
    growth: { str: 2.0, int: 0.3, agi: 0.5, vit: 1.8, spi: 1.0, hp: 36, qi: 10 } },
};

function makeSave(level = 1, overrides = {}) {
  const cfg = CLASS_BASE.sword;
  const attrs = {};
  Object.keys(cfg.attrs).forEach(k => { attrs[k] = cfg.attrs[k] + cfg.growth[k] * (level - 1); });
  const baseMaxHp = cfg.hp + cfg.growth.hp * (level - 1);
  const baseMaxQi = cfg.qi + cfg.growth.qi * (level - 1);
  return {
    level,
    power: 0,
    hp: baseMaxHp,
    baseMaxHp,
    maxHp: baseMaxHp,
    qi: baseMaxQi,
    baseMaxQi,
    maxQi: baseMaxQi,
    attrs,
    classId: 'sword',
    element: 'fire',
    gold: 1000,
    jade: 50,
    refineStones: 5,
    elementStones: 2,
    petFood: 0,
    wingFeathers: 0,
    forgeLayer: 1,
    totalKills: 0,
    rebirth: 0,
    equipment: [],
    inventory: [],
    critBonus: 0,
    critDmgBonus: 0,
    ...overrides,
  };
}

/** 与 docs/02 §24.1 同一口径，用于构造合法上报战力 */
function expectedPower(level) {
  const cfg = CLASS_BASE.sword;
  const attrs = {};
  Object.keys(cfg.attrs).forEach(k => { attrs[k] = cfg.attrs[k] + cfg.growth[k] * (level - 1); });
  const baseMaxHp = cfg.hp + cfg.growth.hp * (level - 1);
  const atk = Math.floor(attrs.str * 4.5);
  const matk = Math.floor(attrs.int * 4.5);
  const def = Math.floor(attrs.vit);
  const mdef = Math.floor(attrs.vit);
  const critRate = Math.min(1, 0.15 + attrs.agi * 0.003);
  return Math.floor(
    (atk + matk) * 1.2 + (def + mdef) * 0.8 + baseMaxHp * 0.1 + critRate * 100 * 1.5 * 0.5
  );
}

async function waitForServer(timeoutMs = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const resp = await fetch(`${BASE}/api/leaderboard`);
      // 未带 token 返回 401 说明服务已就绪
      if (resp.status === 401) return;
    } catch (e) {
      // 服务尚未监听
    }
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error('测试服务端未在超时内启动');
}

async function postSave(saveData) {
  const resp = await fetch(`${BASE}/api/save`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ saveData }),
  });
  return { status: resp.status, body: await resp.json().catch(() => ({})) };
}

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qiji-save-security-'));
  const dbPath = path.join(tmpDir, 'test.db');
  proc = spawn(process.execPath, ['server.js'], {
    cwd: REPO,
    env: { ...process.env, PORT: String(PORT), DB_PATH: dbPath, JWT_SECRET: SECRET },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  await waitForServer();

  const reg = await fetch(`${BASE}/api/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'secuser', password: 'secret123', displayName: '安全测试' }),
  });
  const regBody = await reg.json();
  expect(reg.status, JSON.stringify(regBody)).toBe(200);
  token = regBody.token;
});

test.afterAll(async () => {
  if (proc) {
    proc.kill();
    await new Promise(r => setTimeout(r, 500));
  }
  if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('合法存档被接受，战力由服务端重算并回读', async () => {
  const save = makeSave(1, { power: expectedPower(1) });
  const { status, body } = await postSave(save);
  expect(status, JSON.stringify(body)).toBe(200);
  expect(body.success).toBe(true);

  const load = await fetch(`${BASE}/api/load`, { headers: { Authorization: `Bearer ${token}` } });
  expect(load.status).toBe(200);
  const loaded = await load.json();
  expect(loaded.saveData.level).toBe(1);
  expect(loaded.saveData.power).toBe(expectedPower(1));
  expect(loaded.saveData.attrs.str).toBe(25);
});

test('高等级但数值自洽的存档不被误判（level=600 边界）', async () => {
  const save = makeSave(600, { power: expectedPower(600) });
  const { status, body } = await postSave(save);
  expect(status, JSON.stringify(body)).toBe(200);
});

test('level=1000 直接拒绝并返回明确错误码', async () => {
  const save = makeSave(600, { level: 1000, power: 1e9 });
  const { status, body } = await postSave(save);
  expect(status).toBe(400);
  expect(body.code).toBe('ERR_SAVE_LEVEL_INVALID');
});

test('level=1 但 power=1e9 被重算校验拒绝', async () => {
  const save = makeSave(1, { power: 1e9 });
  const { status, body } = await postSave(save);
  expect(status).toBe(400);
  expect(body.code).toBe('ERR_SAVE_POWER_MISMATCH');
});

test('五维明显超出等级上限被拒绝', async () => {
  const save = makeSave(1, { power: expectedPower(1), attrs: { str: 9999, int: 8, agi: 10, vit: 18, spi: 12 } });
  const { status, body } = await postSave(save);
  expect(status).toBe(400);
  expect(body.code).toBe('ERR_SAVE_ATTR_INVALID');
});

test('伪造掉落装备（战力/槽位非法）被拒绝', async () => {
  const badPowerItem = { id: 'x1', name: '伪造神剑', slot: 'weapon', quality: 'orange', power: 999999, equipped: true, affixes: [] };
  const r1 = await postSave(makeSave(1, { power: expectedPower(1), equipment: [badPowerItem] }));
  expect(r1.status).toBe(400);
  expect(r1.body.code).toBe('ERR_SAVE_ITEM_INVALID');

  const badSlotItem = { id: 'x2', name: '伪造翅膀', slot: 'wing', quality: 'orange', power: 100, equipped: true, affixes: [] };
  const r2 = await postSave(makeSave(1, { power: expectedPower(1), equipment: [badSlotItem] }));
  expect(r2.status).toBe(400);
  expect(r2.body.code).toBe('ERR_SAVE_ITEM_INVALID');
});

test('超出经济上限的金币/灵石被拒绝', async () => {
  const { status, body } = await postSave(makeSave(1, { power: expectedPower(1), gold: 1e15 }));
  expect(status).toBe(400);
  expect(body.code).toBe('ERR_SAVE_VALUE_INVALID');
});

test('排行榜必须鉴权，未登录返回 401', async () => {
  const resp = await fetch(`${BASE}/api/leaderboard?type=power`);
  expect(resp.status).toBe(401);
  const body = await resp.json();
  expect(body.error).toBeTruthy();
});

test('鉴权后排行榜可用，且不会出现被拒绝的伪造值', async () => {
  const resp = await fetch(`${BASE}/api/leaderboard?type=power&limit=10`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(resp.status).toBe(200);
  const body = await resp.json();
  const row = (body.leaderboard || []).find(r => r.username === 'secuser');
  expect(row, JSON.stringify(body)).toBeTruthy();
  expect(row.level).toBeLessThanOrEqual(600);
  expect(row.power).toBeLessThan(1e6);
});

test('缺少 JWT_SECRET 时启动打印明确提示', async () => {
  const port2 = 3102;
  const env = { ...process.env, PORT: String(port2), DB_PATH: path.join(tmpDir, 'nokey.db') };
  delete env.JWT_SECRET;
  const p2 = spawn(process.execPath, ['server.js'], { cwd: REPO, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  p2.stderr.on('data', d => { stderr += d.toString(); });
  p2.stdout.on('data', d => { stderr += d.toString(); });

  const started = Date.now();
  while (Date.now() - started < 10000) {
    if (stderr.includes('JWT_SECRET')) break;
    await new Promise(r => setTimeout(r, 200));
  }
  expect(stderr).toContain('JWT_SECRET');
  p2.kill();
});
