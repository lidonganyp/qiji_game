import { getDb } from '../index.js';

export function recentMessages(limit = 30) {
  const rows = getDb().prepare(`
    SELECT c.id, c.message, c.created_at, u.username, u.display_name
    FROM chat_messages c JOIN users u ON c.user_id = u.id
    ORDER BY c.created_at DESC LIMIT ?
  `).all(limit);
  return rows.reverse();
}

export function lastMessageAt(userId) {
  const row = getDb().prepare(
    'SELECT created_at FROM chat_messages WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'
  ).get(userId);
  return row ? row.created_at : null;
}

export function addMessage(userId, message) {
  const info = getDb().prepare('INSERT INTO chat_messages (user_id, message) VALUES (?, ?)').run(userId, message);
  return Number(info.lastInsertRowid);
}
