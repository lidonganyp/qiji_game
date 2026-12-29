/**
 * Socket 协议常量（前后端同一份，禁止裸字符串）。
 * 约定：意图用动词（move:input / combat:attack），结果用名词（world:move / combat:damage）。
 */
export const PROTOCOL_VERSION = 2;

export const EVT = {
  // 账号与角色
  AUTH_GUEST: 'auth:guest',
  PLAYER_CREATE: 'player:create',
  // 房间
  ROOM_JOIN: 'room:join',
  ROOM_LEAVE: 'room:leave',
  // 移动
  MOVE_INPUT: 'move:input',
  WORLD_MOVE: 'world:move',
  WORLD_CORRECT: 'world:correct',
  // 战斗
  COMBAT_ATTACK: 'combat:attack',
  // S→C：攻击动作广播（只驱动远端表现，伤害仍以 combat:damage 为准）
  COMBAT_ACTION: 'combat:action',
  COMBAT_DAMAGE: 'combat:damage',
  COMBAT_DEATH: 'combat:death',
  // 掉落与拾取
  LOOT_SPAWN: 'loot:spawn',
  LOOT_PICKUP: 'loot:pickup',
  LOOT_DESPAWN: 'loot:despawn',
  // 装备与属性
  EQUIP_SET: 'equip:set',
  EQUIP_UNSET: 'equip:unset',
  PLAYER_STATS: 'player:stats',
  INVENTORY_UPDATE: 'inventory:update',
  // 存档与在线
  SAVE_ACK: 'save:ack',
  ONLINE_COUNT: 'online:count',
  // 旧版保留（旧客户端仍在用）
  CHAT_MESSAGE: 'chat:message',
  HEARTBEAT: 'heartbeat',
};

/** S→C 广播实体种类 */
export const ENTITY_KIND = { PLAYER: 'player', MONSTER: 'monster', LOOT: 'loot' };

export const CORRECT_REASON = { SPEED: 'speed', BLOCKED: 'blocked', OUT_OF_BOUNDS: 'out_of_bounds' };

export const DEFAULT_MAP_ID = 'map_brave_forest';
