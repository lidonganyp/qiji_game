// 使用真实 idleRequest、SQLite、线上序列化与客户端解析路径。时间每轮推进 5 秒模拟常速挂机。
// node scripts/bench-sync.mjs 默认依次测兼容接口与新接口，--full 或 --field 只测一侧。
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { closeDb } from '../apps/server/src/db/index.js';
import { idleRequest } from '../apps/server/src/services/idleService.js';
import { at, fixed, seed, start } from './sync-fixture.mjs';

const realNow = Date.now;

function run(size, scoped) {
  let now = start;
  Date.now = () => now;
  const ms=[],bytes=[],kills=[];
  try {
    seed(size);
    let revision;
    for(let i=0;i<60;i++){
      now+=5000;
      const cmd = scoped ? {type:'sync',scope:'field',bagRevision:revision} : {type:'sync'};
      const begin = performance.now();
      const result = idleRequest(1,cmd);
      const json = JSON.stringify(result);
      const client = JSON.parse(json);
      const duration = performance.now() - begin;
      assert.ok(client.s && !client.error && !client.s.pending);
      assert.equal(client.s.gameSpeed,1);
      assert.equal(client.world.players.length,scoped?1:size);
      assert.equal(client.world.market.length,scoped?0:size-1);
      revision=client.s.bagRevision;
      kills.push(client.s.kills);
      if(i>=10){ms.push(duration);bytes.push(Buffer.byteLength(json));}
    }
    return {p50:fixed(at(ms,.5)),p95:fixed(at(ms,.95)),avgBytes:Math.round(bytes.reduce((n,x)=>n+x,0)/bytes.length),kills:kills.at(-1)};
  } finally { closeDb();Date.now = realNow; }
}

console.log(process.version, '同机内存 SQLite · 四人常速挂机 · 预热 10 次，采样 50 次 · 毫秒 · 含服务端执行、JSON 编码和客户端解码');
for(const size of [1,100,1000]){
  const full = !process.argv.includes('--field') && run(size,false);
  const field = !process.argv.includes('--full') && run(size,true);
  if(full && field) assert.equal(full.kills,field.kills);
  console.log(JSON.stringify({accounts:size,listings:size-1,full,field,
    p50Ratio:full&&field?fixed(full.p50/field.p50):undefined}));
}
