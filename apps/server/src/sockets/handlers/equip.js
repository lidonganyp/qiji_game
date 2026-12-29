import { EVT } from '@qiji/shared/protocol';
import { playerOf, persistPlayer } from './world.js';

export function registerEquipHandlers(socket, world) {
  const reply = (cb, player, result) => {
    if (!result.ok) return cb({ ok: false, reason: result.reason });
    player.dirty = true;
    const snapshot = player.state.snapshot();
    cb({
      ok: true,
      equipment: snapshot.equipment,
      inventory: snapshot.inventory,
      stats: snapshot.stats,
      power: snapshot.power,
    });
    world.room.emitToUser(player.userId, EVT.PLAYER_STATS, player.state.statsPayload());
    world.room.emitToUser(player.userId, EVT.INVENTORY_UPDATE, { inventory: snapshot.inventory });
    persistPlayer(world, player);
  };

  socket.on(EVT.EQUIP_SET, (payload, ack) => {
    const cb = typeof ack === 'function' ? ack : () => {};
    const player = playerOf(socket, world);
    if (!player) return cb({ ok: false, reason: 'not_in_room' });
    reply(cb, player, player.state.equip(payload?.itemId));
  });

  socket.on(EVT.EQUIP_UNSET, (payload, ack) => {
    const cb = typeof ack === 'function' ? ack : () => {};
    const player = playerOf(socket, world);
    if (!player) return cb({ ok: false, reason: 'not_in_room' });
    reply(cb, player, player.state.unequip(payload?.itemId));
  });
}
