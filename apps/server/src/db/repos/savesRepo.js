import { getDb } from '../index.js';

export function findByUserId(userId) {
  return getDb().prepare('SELECT * FROM game_saves WHERE user_id = ?').get(userId);
}

export function loadSaveData(userId) {
  const row = findByUserId(userId);
  if (!row) return null;
  try {
    return JSON.parse(row.save_data);
  } catch {
    return null;
  }
}

export function savePlayerRow({
  userId, saveData, power = 0, level = 1, forgeLayer = 1, totalKills = 0,
  rebirth = 0, gold = 0, version = 1, mapId = null, posX = null, posY = null,
}) {
  getDb().prepare(`
    INSERT INTO game_saves (user_id, save_data, power, level, forge_layer, total_kills, rebirth, gold,
                            version, map_id, pos_x, pos_y, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id) DO UPDATE SET
      save_data = excluded.save_data, power = excluded.power, level = excluded.level,
      forge_layer = excluded.forge_layer, total_kills = excluded.total_kills,
      rebirth = excluded.rebirth, gold = excluded.gold, version = excluded.version,
      map_id = excluded.map_id, pos_x = excluded.pos_x, pos_y = excluded.pos_y,
      updated_at = CURRENT_TIMESTAMP
  `).run(userId, JSON.stringify(saveData), power, level, forgeLayer, totalKills,
    rebirth, gold, version, mapId, posX, posY);
}

export function leaderboard(sortColumn, limit) {
  const allowed = new Set(['power', 'level', 'forge_layer', 'total_kills']);
  const col = allowed.has(sortColumn) ? sortColumn : 'power';
  return getDb().prepare(`
    SELECT u.id, u.username, u.display_name, s.power, s.level, s.forge_layer, s.total_kills, s.rebirth, s.gold
    FROM game_saves s JOIN users u ON s.user_id = u.id
    ORDER BY s.${col} DESC LIMIT ?
  `).all(limit);
}

export function rankOf(userId) {
  const save = getDb().prepare('SELECT power FROM game_saves WHERE user_id = ?').get(userId);
  if (!save) return null;
  const above = getDb().prepare('SELECT COUNT(*) AS count FROM game_saves WHERE power > ?').get(save.power);
  const total = getDb().prepare('SELECT COUNT(*) AS count FROM game_saves').get();
  return { rank: above.count + 1, total: total.count, power: save.power };
}

export function summaryOf(userId) {
  return getDb().prepare(`
    SELECT power, level, forge_layer, total_kills, rebirth, save_data
    FROM game_saves WHERE user_id = ?
  `).get(userId);
}
