import { EVT } from '@qiji/shared/protocol';
import { playerAttack } from '../../game/combat.js';
import { playerOf } from './world.js';

export function registerCombatHandlers(socket, world) {
  socket.on(EVT.COMBAT_ATTACK, (payload, ack) => {
    const cb = typeof ack === 'function' ? ack : () => {};
    const player = playerOf(socket, world);
    if (!player) return cb({ accepted: false, reason: 'not_in_room' });
    cb(playerAttack(world.room, player, payload?.targetId));
  });
}
