import { getDb } from '../index.js';

export function setOnline(userId, online, map = 'main') {
  getDb().prepare(`
    INSERT INTO player_presence (user_id, online, current_map, last_heartbeat)
    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id) DO UPDATE SET online = excluded.online, current_map = excluded.current_map,
      last_heartbeat = CURRENT_TIMESTAMP
  `).run(userId, online ? 1 : 0, map);
}

export function heartbeat(userId, map = 'main') {
  setOnline(userId, true, map);
}

export function onlinePlayers(limit = 50) {
  return getDb().prepare(`
    SELECT u.id, u.display_name, u.username, p.current_map, p.last_heartbeat,
           COALESCE(s.level, 1) AS level, COALESCE(s.power, 0) AS power
    FROM player_presence p
    JOIN users u ON p.user_id = u.id
    LEFT JOIN game_saves s ON s.user_id = u.id
    WHERE p.online = 1
    ORDER BY s.power DESC
    LIMIT ?
  `).all(limit);
}
