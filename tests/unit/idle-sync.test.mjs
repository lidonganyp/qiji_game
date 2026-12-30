import test from 'node:test';
import assert from 'node:assert/strict';
import { initDb, closeDb } from '../../apps/server/src/db/index.js';
import { idleRequest } from '../../apps/server/src/services/idleService.js';
import { account, act, view } from '../../apps/server/src/game/idle.js';
import { fixture } from '../../scripts/bench-idle.mjs';

function setup(t) {
  let now=Date.parse('2026-12-10T03:00:00+08:00');
  t.mock.method(Date,'now',()=>now);
  const db=initDb(':memory:');
  t.after(closeDb);
  function command(id,type,params={}) {
    const data=idleRequest(id,{type,...params});
    assert.equal(data.error,undefined);
    return JSON.parse(JSON.stringify(data));
  }
  for(let id=1;id<=3;id++){
    db.prepare('INSERT INTO users(username,password_hash,display_name) VALUES(?,?,?)')
      .run('player'+id,'-','冒险者'+id);
    command(id,'create',{job:'剑士'});
  }
  return { command, wait:ms=>{now+=ms;} };
}
const scope='field';
test('换装预览与实际穿戴逐件对照，覆盖空部位、换套损益、跨职业及奇数生命词条',()=>{
  const state=fixture(4,44);
  for(const [n,i] of state.bag.entries()){
    i.set=['霜星','霜星','星陨','赤月','流焰'][n%5];
    if(n%2)i.bonus={key:'hp',value:111};
    if(n%9===0)i.owner=-1;
    i.lv=n%16;
    i.add=n%11;
    i.gem=n%6;
  }
  for(let main=0;main<4;main++){
    state.main=main;
    const snapshot=view(state);
    for(const item of snapshot.bag){
      if(item.owner!==-1 || (item.job && item.job!==state.heroes[main].job)){
        assert.equal(item.delta,undefined);
        continue;
      }
      const trial={...state,bag:state.bag.map(x=>({...x}))};
      act(trial,{type:'equip',id:item.id});
      assert.equal(item.delta,account(trial).power-snapshot.power);
    }
  }
});
function merge(previous, patch) {
  const {bagStart, ...snapshot}=patch;
  if(bagStart===undefined)return snapshot;
  assert.equal(bagStart,previous.bag.length);
  return {...snapshot,bag:previous.bag.concat(patch.bag),stages:previous.stages,unlockAt:previous.unlockAt};
}

test('按需加载只返回界面所需数据，申请、邀请和成交提醒仍会到达挂机页', t=>{
  const {command}=setup(t);
  command(3,'chat',{channel:'world',text:'组队'});
  command(2,'friendAdd',{id:1});
  const first=command(1,'sync',{scope});
  assert.deepEqual(first.world.players,[{id:1,name:'冒险者1'}]);
  assert.deepEqual(first.world.incoming,[2]);
  command(1,'friendAccept',{id:2});
  command(2,'invite',{id:1,boss:0});
  const item=first.s.bag.find(i=>!i.bound);
  const listing=command(1,'list',{scope:'market',currency:'dia',price:45,id:item.id});
  const compact=command(1,'sync',{scope}).world;
  assert.equal(compact.invites.length,1);
  assert.deepEqual(compact.chat,[]);
  assert.deepEqual(compact.market,[]);
  const market=command(2,'sync',{scope:'market'}).world;
  assert.equal(market.market[0].id,listing.world.market[0].id);
  assert.equal(market.players.find(p=>p.id===1).name,'冒险者1');
  assert.equal(market.players.some(p=>p.id===3),false);
  const guild=command(2,'sync',{scope:'guild'}).world;
  assert.equal(guild.chat.at(-1).text,'组队');
  assert.equal(guild.players.length,3);
  assert.equal(guild.market.length,0);
  const full=command(1,'sync').world;
  assert.equal(full.players.length,3);
  assert.equal(full.market.length,1);
  assert.equal(full.chat.length,1);
  command(2,'buy',{id:market.market[0].id,scope:'market'});
  const after=command(1,'sync',{scope});
  assert.match(after.world.notice.text,/已售出/);
  assert.equal(after.s.dia,first.s.dia+45);
});

test('连续五秒增量同步与全量逐字段一致，跨设备换装、升级、切换角色、交易后补发完整背包', t=>{
  const {command,wait}=setup(t);
  const read=bagRevision=>command(1,'sync',{scope,bagRevision}).s;
  let local=read();
  assert.equal(local.stages.length,45);
  let pulled=0;
  for(let i=0;i<40;i++){
    wait(5000);
    const patch=read(local.bagRevision);
    assert.equal(patch.stages,undefined);
    assert.equal(patch.bagStart,local.bag.length);
    pulled+=patch.bag.length;
    local=merge(local,patch);
    assert.deepEqual(local,command(1,'sync').s);
  }
  assert.ok(pulled>0);
  const before=local.bagRevision;
  const armor=local.bag.find(i=>i.slot==='铠甲');
  command(1,'equip',{id:armor.id});
  local=read(before);
  assert.equal(local.bagStart,undefined);
  assert.equal(local.bag.find(i=>i.id===armor.id).owner,0);
  command(1,'upgrade',{id:armor.id});
  local=read(local.bagRevision);
  assert.equal(local.bagStart,undefined);
  command(1,'recruit',{job:'弓箭手'});
  command(1,'main',{index:1});
  local=read(local.bagRevision);
  assert.equal(local.bagStart,undefined);
  assert.equal(local.main,1);
  const sellable=local.bag.find(i=>!i.bound);
  command(1,'list',{id:sellable.id,currency:'gold',price:10});
  local=read(local.bagRevision);
  assert.equal(local.bagStart,undefined);
  assert.ok(!local.bag.some(i=>i.id===sellable.id));
  const other=command(3,'sync').s.bagRevision;
  assert.deepEqual(read(other),local);
  wait(3600000);
  const pending=merge(local,read(local.bagRevision));
  assert.deepEqual(pending,command(1,'sync').s);
  command(1,'claim',{id:pending.pending.id});
  assert.deepEqual(read(local.bagRevision),command(1,'sync').s);
});

test('另一设备先同步新掉落、重复请求或收到组队奖励均不漏装，旧版接口始终给出全量', t=>{
  const {command,wait}=setup(t);
  const bagRevision=command(1,'sync',{scope}).s.bagRevision;
  wait(50000);
  const patch=command(1,'sync',{scope,bagRevision});
  assert.ok(patch.s.bag.length);
  const full=command(1,'sync',{scope,bagRevision});
  assert.equal(full.s.bagStart,undefined);
  assert.equal(full.s.bag.length,4+patch.s.bag.length);
  const plain=command(1,'sync',{bagRevision:full.s.bagRevision});
  assert.deepEqual(plain.s,full.s);
  command(2,'friendAdd',{id:1});
  command(1,'friendAccept',{id:2});
  const invite=command(2,'invite',{id:1,boss:0}).world.invites[0];
  command(1,'accept',{id:invite.id});
  command(2,'fight',{boss:0,team:[invite.id]});
  const received=command(1,'sync',{scope,bagRevision:full.s.bagRevision});
  assert.equal(received.s.bagStart,undefined);
  assert.equal(received.s.bag.length,1+full.s.bag.length);
  assert.match(received.world.notice.text,/助战/);
});
