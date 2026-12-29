import { getDb } from '../index.js';

export function findById(id) {
  return getDb().prepare('SELECT * FROM users WHERE id = ?').get(id);
}

export function findByUsername(username) {
  return getDb().prepare('SELECT * FROM users WHERE username = ?').get(username);
}

export function createUser({ username, passwordHash, displayName, isGuest = 0, guestKey = null }) {
  const info = getDb().prepare(`
    INSERT INTO users (username, password_hash, display_name, is_guest, guest_key)
    VALUES (?, ?, ?, ?, ?)
  `).run(username, passwordHash, displayName, isGuest ? 1 : 0, guestKey);
  return Number(info.lastInsertRowid);
}

export function touchLogin(id) {
  getDb().prepare('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?').run(id);
}

export function updateDisplayName(id, displayName) {
  getDb().prepare('UPDATE users SET display_name = ? WHERE id = ?').run(displayName, id);
}
