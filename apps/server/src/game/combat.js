import { CombatSystem, resolveHit, resolveMonsterHit } from '@qiji/shared';
import { REALTIME } from '@qiji/shared/config/constants.js';
import { EVT } from '@qiji/shared/protocol';
import { rollDrop, createGroundItem, lootWire } from './loot.js';

const combatSystem = new CombatSystem();
export const ATTACK_COOLDOWN_MS = REALTIME.ATTACK_COOLDOWN_MS;

/**
 * 玩家攻击怪物：服务端计算伤害、判定死亡、结算奖励与掉落。
 * 客户端只播表现，数值以 combat:damage 为准（验收 §8.2-3）。
 */
export function playerAttack(room, player, targetId) {
  const now = Date.now();
  const cooldownLeft = player.lastAttackAt + ATTACK_COOLDOWN_MS - now;
  if (cooldownLeft > 0) return { accepted: false, cooldownMs: cooldownLeft, reason: 'cooldown' };
  if (player.state.isDead) return { accepted: false, reason: 'dead' };
  const target = room.monsters.get(targetId);
  if (!target || !target.alive) return { accepted: false, reason: 'no_target' };
  const dist = Math.hypot(target.x - player.x, target.y - player.y);
  if (dist > REALTIME.ATTACK_RANGE) return { accepted: false, reason: 'out_of_range' };

  player.lastAttackAt = now;
  const stats = player.state.getStats();
  const hit = resolveHit({
    atk: stats.classAtk,
    critRate: stats.critRate,
    critDmgMult: stats.critDmgMult,
    dmgReduce: 0,
    element: player.state.get('element'),
    targetElement: target.element,
  });
  target.hp = Math.max(0, target.hp - hit.amount);
  if (!target.firstHitUserId) target.firstHitUserId = player.userId;

  // 攻击动作广播：仅驱动远端动画，伤害数值仍由 combat:damage 决定
  room.emit(EVT.COMBAT_ACTION, {
    sourceId: player.id,
    targetId: target.id,
    dir: player.dir,
    t: now,
  });

  room.emit(EVT.COMBAT_DAMAGE, {
    sourceId: player.id, targetId: target.id, amount: hit.amount, crit: hit.crit,
    elementMult: hit.elementMult, hpAfter: target.hp, maxHp: target.maxHp, t: now,
  });

  if (target.hp <= 0) killMonster(room, target, player, now);
  return { accepted: true };
}

function killMonster(room, monster, killer, now) {
  monster.alive = false;
  monster.moving = false;
  monster.respawnAt = now + REALTIME.MONSTER_RESPAWN_MS;
  const rewards = combatSystem.calculateRewards(monster.level || 1);

  killer.state.data.totalKills = (killer.state.data.totalKills || 0) + 1;
  killer.state.addExp(rewards.exp);
  killer.state.addGold(rewards.gold);
  killer.dirty = true;

  room.emit(EVT.COMBAT_DEATH, {
    targetId: monster.id, killerId: killer.id, exp: rewards.exp, gold: rewards.gold, kind: 'monster',
  });

  const item = rollDrop(killer.state.data);
  if (item) {
    const ownerId = monster.firstHitUserId || killer.userId;
    const ground = createGroundItem({ item, x: monster.x, y: monster.y, ownerId });
    room.loot.set(ground.id, ground);
    room.emit(EVT.LOOT_SPAWN, lootWire(ground));
  }
  room.pushStats(killer);
}

/** 怪物攻击玩家（同一伤害公式反向） */
export function monsterAttack(room, monster, player, now) {
  if (now - monster.lastAttackAt < REALTIME.MONSTER_ATTACK_COOLDOWN_MS) return;
  monster.lastAttackAt = now;
  if (player.state.isDead) return;
  const stats = player.state.getStats();
  const hit = resolveMonsterHit({
    atk: monster.power,
    dmgReduce: stats.dmgReduce,
    element: monster.element,
    targetElement: player.state.get('element'),
  });
  player.state.damage(hit.amount);
  player.dirty = true;
  room.emit(EVT.COMBAT_DAMAGE, {
    sourceId: monster.id, targetId: player.id, amount: hit.amount, crit: hit.crit,
    elementMult: hit.elementMult, hpAfter: player.state.data.hp, maxHp: stats.maxHp, t: now,
  });
  if (player.state.isDead) {
    player.respawnAt = now + REALTIME.PLAYER_RESPAWN_MS;
    player.moving = false;
    room.emit(EVT.COMBAT_DEATH, {
      targetId: player.id, killerId: monster.id, exp: 0, gold: 0, kind: 'player',
    });
  }
  room.pushStats(player);
}

/** 玩家复活：回出生点并满血（切片规则，不做死亡惩罚） */
export function respawnPlayer(room, player, now) {
  const spawn = room.map.playerSpawn;
  player.state.data.hp = player.state.getStats().maxHp;
  player.x = spawn.x;
  player.y = spawn.y;
  player.dir = 'down';
  player.moving = false;
  player.respawnAt = 0;
  player.lastInputAt = now;
  player.dirty = true;
  room.pushStats(player);
}
