/**
 * Socket 载荷结构（JSDoc typedef，运行时不做校验；校验在服务端 handler 内做轻量检查）。
 * @typedef {{ token?: string }} AuthHandshake
 * @typedef {{ name?: string, token?: string }} AuthGuestPayload
 * @typedef {{ token: string, userId: number, displayName: string, hasCharacter: boolean }} AuthGuestAck
 * @typedef {{ classId: string, displayName?: string }} PlayerCreatePayload
 * @typedef {{ classId: string, displayName: string, level: number, exp: number, expNext: number,
 *   gold: number, hp: number, maxHp: number, qi: number, maxQi: number, power: number,
 *   attrs: Record<string, number>, stats: object, inventory: object[], equipment: object[],
 *   totalKills: number }} PlayerSnapshot
 * @typedef {{ mapId?: string, token?: string }} RoomJoinPayload
 * @typedef {{ roomId: string, tick: number, self: object, players: object[], monsters: object[],
 *   groundItems: object[], map: { width: number, height: number, tileW: number, tileH: number } }} RoomJoinAck
 * @typedef {{ seq: number, x: number, y: number, dir: 'down'|'left'|'right'|'up', moving: boolean }} MoveInputPayload
 * @typedef {{ id: string, kind: 'player'|'monster', x: number, y: number, dir: string,
 *   moving: boolean, hp?: number, maxHp?: number, name?: string, classId?: string }} EntityState
 * @typedef {{ t: number, entities: EntityState[] }} WorldMovePayload
 * @typedef {{ x: number, y: number, reason: string }} WorldCorrectPayload
 * @typedef {{ targetId: string, seq?: number }} CombatAttackPayload
 * @typedef {{ accepted: boolean, cooldownMs?: number, reason?: string }} CombatAttackAck
 * @typedef {{ sourceId: string, targetId: string, amount: number, crit: boolean,
 *   elementMult: number, hpAfter: number, maxHp: number, t: number }} CombatDamagePayload
 * @typedef {{ sourceId: string, targetId: string, dir: string, t: number }} CombatActionPayload
 * @typedef {{ targetId: string, killerId: string, exp: number, gold: number, kind: string }} CombatDeathPayload
 * @typedef {{ id: string, item: object, x: number, y: number, ownerId: number, expireAt: number,
 *   protectUntil: number }} LootSpawnPayload
 * @typedef {{ id: string }} LootPickupPayload
 * @typedef {{ ok: boolean, item?: object, inventory?: object[], reason?: string }} LootPickupAck
 * @typedef {{ id: string, byPlayerId: number }} LootDespawnPayload
 * @typedef {{ itemId: string }} EquipSetPayload
 * @typedef {{ equipment: object[], inventory: object[], stats: object, power: number }} EquipSetAck
 * @typedef {{ level: number, exp: number, expNext: number, hp: number, maxHp: number, qi: number,
 *   maxQi: number, gold: number, stats: object, power: number }} PlayerStatsPayload
 */
export {};
