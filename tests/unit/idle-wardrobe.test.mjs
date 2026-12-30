import assert from 'node:assert/strict';
import test from 'node:test';
import { act, advance, drop, fresh, itemView, power, simulate, space, used, view } from '../../apps/server/src/game/idle.js';

function full(roll=0){
  const s=fresh('剑士',0);
  while(space(s)>0)s.bag.push(drop(s,'idle',()=>roll));
  return s;
}

test('120 格起步，空槽穿戴与换装、满包卸下、两种货币扩至 500，拒绝过期报价和伪造扣款',()=>{
  const s=full();
  const wear=n=>act(s,{type:'equip',id:s.bag[n].id});
  wear(0);assert.equal(used(s),119);
  const delta=view(s).bag[3].delta;
  const old=power(s);
  wear(3);assert.equal(used(s),119);
  assert.equal(power(s),old+delta);
  s.bag.push(drop(s));
  assert.throws(()=>act(s,{type:'unequip',id:s.bag[3].id}),/已满/);
  wear(0);assert.equal(space(s),0);
  const request={type:'expand',currency:'gold',size:120,cost:100000};
  for(const patch of [{cost:-1},{size:140},{currency:'boundDia'},{cost:50}]){
    assert.throws(()=>act(s,{...request,...patch}));
  }
  const gold=s.gold;
  act(s,request);
  assert.equal(s.gold,gold-100000);
  assert.throws(()=>act(s,request));
  assert.equal(space(s),20);
  act(s,{type:'unequip',id:s.bag[0].id});
  s.dia=900;
  for(let size=140;size<500;size+=20)act(s,{type:'expand',size,currency:'dia',cost:50});
  assert.equal(s.dia,0);
  assert.equal(view(s).bagMax,500);
  assert.equal(view(s).expansion,null);
  assert.throws(()=>act(s,{...request,size:500}));
  assert.equal(s.boundDia,160);
});

test('满包先自动回收新蓝紫，橙装替换低阶库存，保护已购买、已培养、穿戴和绑定装备',()=>{
  for(const roll of [.7,.2]){
    const s=full();
    const old=structuredClone(s.bag);
    const price=itemView(drop(s,'idle',()=>roll)).sell.gold;
    const gold=s.gold;
    advance(s,59000,()=>roll);
    assert.equal(s.pending,null);
    assert.equal(s.recycled,Math.floor(s.kills/6));
    assert.equal(s.gold,gold+s.kills*180+price*s.recycled);
    assert.deepEqual(s.bag,old);
  }
  const s=full(.6);
  act(s,{type:'equip',id:s.bag[1].id});
  s.bag.push(drop(s));
  ['bound','trained','purchased','locked','protected','gem','add'].forEach((key,k)=>{s.bag[k+4][key]=1;});
  const kept=s.bag.slice(0,11);
  advance(s,59000,()=>0);
  assert.equal(s.pending,null);
  assert.equal(space(s),0);
  assert.ok(s.bagRevision && s.recycled>0);
  assert.ok(kept.every(i=>s.bag.includes(i)));
  assert.equal(s.bag.at(-1).quality,'orange');
});

test('离线蓝紫包满只在认领时回收，回收前扩容则保留对应掉落，同批不能重复领取',()=>{
  const s=full();
  advance(s,3600000,()=>.24);
  const preview=view(s).pending;
  assert.equal(preview.autoCount,24);
  assert.equal(preview.missing,0);
  const gold=s.gold;
  const a={type:'claim',id:preview.id};
  const other=structuredClone(s);
  act(s,a);
  assert.equal(s.gold,gold+preview.gold+preview.autoGold);
  assert.throws(()=>act(s,a),/领取/);
  act(other,{type:'expand',currency:'dia',cost:50,size:120});
  assert.equal(view(other).pending.autoCount,4);
  act(other,a);
  assert.equal(used(other),140);
  assert.equal(other.recycled,4);
});

test('手动回收不限制绑定、强15、追10、宝石5与品质，单件可明确回收穿戴中的装备',()=>{
  for(const quality of ['blue','purple','orange']){
    const s=fresh('剑士');
    const i=s.bag[0];
    Object.assign(i,{quality,lv:15,add:10,gem:5,bound:true});
    const currency=quality==='orange'?'dia':'gold';
    const quote=itemView(i).sell[currency],before=s[currency];
    act(s,{type:'salvage',ids:[i.id],quality,quote});
    assert.equal(s[currency],before+quote);
    const id=s.bag[0].id;
    act(s,{type:'equip',id});
    assert.throws(()=>act(s,{type:'sell',id}));
    act(s,{type:'sell',id,wornBy:0});
    assert.equal(s.bag.length,2);
  }
});

test('宠物从一品到十品满级，升品战力不倒退，单人模拟与面板的出战属性一致',()=>{
  const s=fresh('剑士',0);
  s.food=99000;s.spirit=45;
  const promote={type:'promote',index:0};
  for(let rank=1;rank<=10;rank++){
    assert.throws(()=>act(s,promote));
    while(s.pets[0].lv<100)act(s,{type:'feed',index:0});
    const before=power(s);
    if(rank!==10){
      act(s,promote);
      assert.equal(s.pets[0].rank,rank+1);
      assert.equal(s.pets[0].lv,1);
      assert.ok(power(s)>before);
      const v=view(s);
      const effective=v.power*.6+v.attack*1.8;
      assert.equal(simulate(s,1000,20).work,1000*Math.round(36000*effective/(effective+v.stage.need)));
    }
  }
  assert.equal(s.spirit,0);
  assert.equal(s.food,0);
  assert.throws(()=>act(s,promote),/最高/);
  assert.throws(()=>act(s,{type:'feed',index:0}),/满级/);
});

test('幸运宝石提升追加成功率，保护符避免降级，失败消耗道具，库存不足不扣款',()=>{
  const s=fresh('魔法师',0);
  const i=s.bag[0],id=i.id;
  i.add=8;
  act(s,{type:'add',id},0,()=>.59);
  assert.equal(i.add,8);
  act(s,{type:'add',id,lucky:true},0,()=>.59);
  assert.equal(i.add,9);
  act(s,{type:'add',id,lucky:true},0,()=>.99);
  assert.equal(i.add,9);assert.equal(s.luck,3);
  i.lv=11;
  const rolls=[.99,0];
  act(s,{type:'upgrade',id,protect:true},0,()=>rolls.shift());
  assert.equal(i.lv,11);assert.equal(s.ward,1);
  s.luck=0;s.ward=0;
  const before=structuredClone(s);
  assert.throws(()=>act(s,{type:'add',id,lucky:true}));
  assert.throws(()=>act(s,{type:'upgrade',id,protect:true}));
  assert.deepEqual(before,s);
});
