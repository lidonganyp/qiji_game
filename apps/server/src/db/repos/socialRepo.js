/**
 * 旧社交系统（组队 / 交易 / 通知）SQL 收敛。
 * 切片不启用对应 UI，但旧客户端仍在用，保留可用。
 */
import { getDb } from '../index.js';

export function createTeam(leaderId, name) {
  const info = getDb().prepare('INSERT INTO teams (leader_id, name) VALUES (?, ?)').run(leaderId, name);
  const teamId = Number(info.lastInsertRowid);
  getDb().prepare('INSERT INTO team_members (team_id, user_id, role) VALUES (?, ?, ?)').run(teamId, leaderId, 'leader');
  return teamId;
}

export function teamOfUser(userId) {
  return getDb().prepare('SELECT team_id FROM team_members WHERE user_id = ?').get(userId);
}

export function joinTeam(teamId, userId) {
  const team = getDb().prepare('SELECT max_members FROM teams WHERE id = ?').get(teamId);
  if (!team) return { ok: false, reason: 'not_found' };
  const count = getDb().prepare('SELECT COUNT(*) AS count FROM team_members WHERE team_id = ?').get(teamId);
  if (count.count >= team.max_members) return { ok: false, reason: 'full' };
  getDb().prepare('INSERT OR IGNORE INTO team_members (team_id, user_id) VALUES (?, ?)').run(teamId, userId);
  return { ok: true };
}

export function leaveTeam(userId) {
  getDb().prepare('DELETE FROM team_members WHERE user_id = ?').run(userId);
}

export function teamInfo(userId) {
  const member = teamOfUser(userId);
  if (!member) return { team: null };
  const team = getDb().prepare('SELECT * FROM teams WHERE id = ?').get(member.team_id);
  const members = getDb().prepare(`
    SELECT u.id, u.display_name, tm.role, COALESCE(s.level, 1) AS level, COALESCE(s.power, 0) AS power
    FROM team_members tm JOIN users u ON tm.user_id = u.id
    LEFT JOIN game_saves s ON s.user_id = u.id
    WHERE tm.team_id = ?
  `).all(member.team_id);
  return { team, members };
}

export function proposeTrade({ senderId, receiverId, items, gold }) {
  const info = getDb().prepare(`
    INSERT INTO trades (sender_id, receiver_id, sender_items, sender_gold) VALUES (?, ?, ?, ?)
  `).run(senderId, receiverId, JSON.stringify(items || []), gold || 0);
  const tradeId = Number(info.lastInsertRowid);
  addNotification(receiverId, 'trade_request', JSON.stringify({ tradeId, from: senderId }));
  return tradeId;
}

export function acceptTrade(tradeId, userId) {
  const trade = getDb().prepare(
    'SELECT * FROM trades WHERE id = ? AND receiver_id = ? AND status = ?'
  ).get(tradeId, userId, 'pending');
  if (!trade) return { ok: false };
  getDb().prepare("UPDATE trades SET status = 'completed', completed_at = CURRENT_TIMESTAMP WHERE id = ?").run(tradeId);
  return { ok: true };
}

export function rejectTrade(tradeId, userId) {
  getDb().prepare("UPDATE trades SET status = 'rejected' WHERE id = ? AND receiver_id = ?").run(tradeId, userId);
  return { ok: true };
}

export function pendingTrades(userId) {
  return getDb().prepare(`
    SELECT t.*, u1.display_name AS sender_name, u2.display_name AS receiver_name
    FROM trades t
    JOIN users u1 ON t.sender_id = u1.id
    JOIN users u2 ON t.receiver_id = u2.id
    WHERE (t.sender_id = ? OR t.receiver_id = ?) AND t.status = 'pending'
    ORDER BY t.created_at DESC
  `).all(userId, userId);
}

export function addNotification(userId, type, payload) {
  getDb().prepare('INSERT INTO notifications (user_id, type, payload) VALUES (?, ?, ?)').run(userId, type, payload);
}

export function unreadNotifications(userId) {
  return getDb().prepare(
    'SELECT * FROM notifications WHERE user_id = ? AND read = 0 ORDER BY created_at DESC LIMIT 20'
  ).all(userId);
}

export function markNotificationsRead(userId, lastId = 999999) {
  getDb().prepare('UPDATE notifications SET read = 1 WHERE user_id = ? AND id <= ?').run(userId, lastId);
}
