import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../../apps/server/src/game/room.js';
import { PlayerEntity } from '../../apps/server/src/game/player.js';
import { playerAttack } from '../../apps/server/src/game/combat.js';
import { PlayerState, createInitialState } from '@qiji/shared/domain/PlayerState.js';

function makeRoom() {
  const events = [];
  const io = {
    to: () => ({
      emit: (evt, payload) => events.push({ evt, payload }),
    }),
  };
  const map = {
    width: 20,
    height: 20,
    tileW: 32,
    tileH: 32,
    pixelWidth: 640,
    pixelHeight: 640,
    playerSpawn: { x: 320, y: 320 },
    monsterSpawns: [{ x: 340, y: 320 }],
    isWalkable: () => true,
  };
  const room = new Room({ io, id: 'test-room', mapId: 'test-map', map });
  return { room, events };
}

function makePlayer({ userId = 1, x = 320, y = 320 } = {}) {
  const state = new PlayerState({ data: createInitialState({ classId: 'sword', displayName: `P${userId}` }) });
  return new PlayerEntity({ userId, socketId: `s${userId}`, state, x, y, name: `P${userId}`, classId: 'sword' });
}

test('Room.onlineCount：只统计在线玩家，宽限期断线玩家不计入', () => {
  const { room } = makeRoom();
  const p1 = makePlayer({ userId: 1 });
  const p2 = makePlayer({ userId: 2 });
  room.addPlayer(p1);
  room.addPlayer(p2);
  assert.equal(room.onlineCount(), 2);

  p1.online = false; // 断线宽限（实体仍保留）
  p1.disconnectAt = Date.now();
  assert.equal(room.onlineCount(), 1);
  assert.equal(room.players.size, 2, '断线宽限期内实体仍保留');

  room.removePlayer(1);
  assert.equal(room.onlineCount(), 1);
});

test('玩家攻击：先广播 combat:action，再广播权威伤害，怪物 HP 按广播数值扣减', () => {
  const { room, events } = makeRoom();
  const player = makePlayer();
  room.addPlayer(player);
  const monster = [...room.monsters.values()][0];
  monster.hp = 500;
  monster.maxHp = 500;

  const ack = playerAttack(room, player, monster.id);
  assert.equal(ack.accepted, true);

  const actionIdx = events.findIndex(e => e.evt === 'combat:action');
  const damageIdx = events.findIndex(e => e.evt === 'combat:damage');
  assert.ok(actionIdx >= 0, '应广播 combat:action');
  assert.ok(damageIdx > actionIdx, 'combat:action 应先于伤害广播');

  const action = events[actionIdx].payload;
  const damage = events[damageIdx].payload;
  assert.equal(action.sourceId, player.id);
  assert.equal(action.targetId, monster.id);
  assert.ok(['down', 'left', 'right', 'up'].includes(action.dir));
  assert.equal(damage.amount, 500 - monster.hp, '客户端展示数值应等于服务端扣血');
  assert.equal(damage.hpAfter, monster.hp);
});

test('玩家攻击：冷却期内拒绝，且不会产生第二次伤害广播', () => {
  const { room, events } = makeRoom();
  const player = makePlayer();
  room.addPlayer(player);
  const monster = [...room.monsters.values()][0];
  monster.hp = 500;
  monster.maxHp = 500;

  assert.equal(playerAttack(room, player, monster.id).accepted, true);
  const damageCount = events.filter(e => e.evt === 'combat:damage').length;
  const again = playerAttack(room, player, monster.id);
  assert.equal(again.accepted, false);
  assert.ok(again.cooldownMs > 0);
  assert.equal(events.filter(e => e.evt === 'combat:damage').length, damageCount);
});

test('玩家攻击：超出攻击距离被拒绝', () => {
  const { room } = makeRoom();
  const player = makePlayer({ x: 0, y: 0 });
  room.addPlayer(player);
  const monster = [...room.monsters.values()][0];
  monster.x = 600;
  monster.y = 600;
  const ack = playerAttack(room, player, monster.id);
  assert.equal(ack.accepted, false);
  assert.equal(ack.reason, 'out_of_range');
});
