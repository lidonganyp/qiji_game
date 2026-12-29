import { EVT } from '@qiji/shared/protocol';
import { REALTIME } from '@qiji/shared/config/constants.js';
import { playerOf } from './world.js';

export function registerLootHandlers(socket, world) {
  socket.on(EVT.LOOT_PICKUP, (payload, ack) => {
    const cb = typeof ack === 'function' ? ack : () => {};
    const player = playerOf(socket, world);
    if (!player) return cb({ ok: false, reason: 'not_in_room' });
    const ground = world.room.loot.get(payload?.id);
    if (!ground) return cb({ ok: false, reason: 'gone' });

    const now = Date.now();
    const distance = Math.hypot(ground.x - player.x, ground.y - player.y);
    if (distance > REALTIME.LOOT_PICKUP_RANGE) return cb({ ok: false, reason: 'too_far' });
    // 掉落归属：首击玩家 30s 拾取保护，非归属者被拒（验收 §8.2-7）
    if (now < ground.protectUntil && ground.ownerId !== player.userId) {
      return cb({ ok: false, reason: 'protected' });
    }

    const result = player.state.addItem(ground.item);
    if (!result.added) return cb({ ok: false, reason: result.reason || 'inventory_full' });

    world.room.loot.delete(ground.id);
    player.dirty = true;
    world.room.emit(EVT.LOOT_DESPAWN, { id: ground.id, byPlayerId: player.userId });
    const inventory = player.state.snapshot().inventory;
    world.room.emitToUser(player.userId, EVT.INVENTORY_UPDATE, { inventory });
    cb({ ok: true, item: ground.item, inventory });
  });
}
