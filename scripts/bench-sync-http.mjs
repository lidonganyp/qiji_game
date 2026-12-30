// node scripts/bench-sync-http.mjs [--full | --field]
// 在同一进程内串行压测 HTTP 回环。--full 可单独在只有旧同步协议的版本运行。
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { performance } from 'node:perf_hooks';

const onlyFull = process.argv.includes('--full');
const onlyField = process.argv.includes('--field');
assert.ok(!(onlyFull && onlyField), '请选择 --full、--field 之一，或省略参数以对照两组');

// 在服务端读取配置前指定本次进程专用密钥。旧版和新版均以常速执行，并走真实限流和鉴权。
process.env.JWT_SECRET = randomBytes(32).toString('hex');
process.env.IDLE_GAME_SPEED = '1';
process.env.RATE_LIMIT_DISABLED = '0';
const { createApp } = await import('../apps/server/src/http/app.js');
const { apiLimiter } = await import('../apps/server/src/http/middleware/rateLimit.js');
const { signToken } = await import('../apps/server/src/services/authService.js');
const { closeDb } = await import('../apps/server/src/db/index.js');
const repo = await import('../apps/server/src/db/repos/idleRepo.js');
const { simulate, view } = await import('../apps/server/src/game/idle.js');
const { at, fixed, seed, start } = await import('./sync-fixture.mjs');

const host = '127.0.0.1';
const realNow = Date.now;

// 与客户端相同，收到追加包时保留旧前缀及固定关卡信息。缺失或错位不能静默降级成全量同步。
function reconstruct(state, previous, scoped) {
  if (scoped) assert.ok(state.bagRevision, '挂机同步未返回背包版本');
  if (!scoped || !previous) {
    assert.equal(state.bagStart, undefined);
    return state;
  }
  assert.equal(state.bagStart, previous.bag.length);
  assert.equal(state.bagRevision !== previous.bagRevision, state.bag.length > 0);
  state.bag = state.bag.length ? previous.bag.concat(state.bag) : previous.bag;
  state.stages = previous.stages;
  state.unlockAt = previous.unlockAt;
  delete state.bagStart;
  return state;
}

function verify(client, previous, initial, size, scoped, now) {
  const { world, s } = client;
  assert.ok(s && !s.pending && !client.error);
  assert.equal(s.gameSpeed, 1);
  assert.equal(world.me, 1);
  assert.equal(world.players.length, scoped ? 1 : size);
  assert.equal(world.market.length, scoped ? 0 : size - 1);
  if (scoped) assert.equal(world.scope, 'field');
  const state = reconstruct(s, previous, scoped);
  // 逐件校验实际随机掉落、词条和绑定状态。用同一份存档的全量面板作对照，跨批次不比较随机 UUID。
  const expected = view(JSON.parse(repo.account(1).state));
  assert.deepEqual(state, JSON.parse(JSON.stringify(expected)));
  const { kills } = simulate(initial, now - start, 20 + initial.map * 6);
  assert.equal(state.kills, kills);
  assert.equal(state.bag.length, initial.bag.length + Math.floor(kills / 6));
  assert.equal(state.gold, initial.gold + kills * (180 + initial.map * 65));
  assert.equal(state.dia, initial.dia);
  assert.equal(state.boundDia, initial.boundDia);
  return state;
}

async function run(url, size, scoped) {
  let now = start;
  Date.now = () => now;
  try {
    // 每组会把模拟时钟拨回同一个起点，先清除上一组在回环地址上的限流计数。
    await apiLimiter.resetKey(host);
    const initial = seed(size);
    const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + signToken(1) };
    const ms = [], bytes = [];
    let state;
    for (let i = 0; i < 60; i++) {
      now += 5000;
      const cmd = scoped ? { type: 'sync', scope: 'field', bagRevision: state?.bagRevision } : { type: 'sync' };
      const begin = performance.now();
      const response = await fetch(url, { method: 'POST', headers, body: JSON.stringify(cmd) });
      const json = await response.text();
      const client = JSON.parse(json);
      const duration = performance.now() - begin;

      assert.equal(response.status, 200, client.error);
      const length = Buffer.byteLength(json);
      assert.equal(Number(response.headers.get('content-length')), length);
      state = verify(client, state, initial, size, scoped, now);
      if (i >= 10) { ms.push(duration); bytes.push(length); }
    }
    const { kills, bag, gold, dia, boundDia, stone, gem, food, power } = state;
    return {
      p50: fixed(at(ms, .5)), p95: fixed(at(ms, .95)),
      avgBytes: Math.round(bytes.reduce((sum, n) => sum + n, 0) / bytes.length),
      kills, bagSize: bag.length, gold, dia, boundDia, stone, gem, food, power,
    };
  } finally {
    Date.now = realNow;
    closeDb();
  }
}

const server = createApp({ io: null }).listen(0, host);
try {
  await once(server, 'listening');
  const url = 'http://' + host + ':' + server.address().port + '/api/idle';
  console.log(process.version, 'HTTP 127.0.0.1 · 内存 SQLite · 四人常速挂机 · 每轮推进 5 秒 · 预热 10 次，采样 50 次');
  console.log('P50/P95 毫秒，含请求 JSON 编码、回环传输、限流、鉴权、业务处理和响应 JSON 解码。avgBytes 为响应正文平均字节，不含 HTTP 头。');
  for (const size of [1, 100, 1000]) {
    const full = !onlyField && await run(url, size, false);
    const field = !onlyFull && await run(url, size, true);
    if (full && field) {
      for (const key of ['kills', 'bagSize', 'gold', 'dia', 'boundDia', 'stone', 'gem', 'food', 'power']) {
        assert.equal(field[key], full[key], key + ' 在两种同步协议下应当一致');
      }
    }
    console.log(JSON.stringify({ accounts: size, listings: size - 1, full, field,
      p50Ratio: full && field ? fixed(full.p50 / field.p50) : undefined }));
  }
} finally {
  await new Promise(resolve => server.close(resolve));
}
