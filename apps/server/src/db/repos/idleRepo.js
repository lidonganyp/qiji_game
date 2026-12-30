import { getDb } from '../index.js';

// SQL 只来自本模块的固定模板。每个连接独立缓存，重启或切换测试库时不会复用旧语句。
const prepared = new WeakMap();
function statement(sql) {
  const db = getDb();
  let cache = prepared.get(db);
  if (!cache) prepared.set(db, cache = new Map());
  if (!cache.has(sql)) cache.set(sql, db.prepare(sql));
  return cache.get(sql);
}
const one = (sql, ...args) => statement(sql).get(...args);
const all = (sql, ...args) => statement(sql).all(...args);
const run = (sql, ...args) => statement(sql).run(...args);

// 整次请求互斥。保留本人的计时推进，即使随后命令失败也不会重掷离线掉落。
export function transaction(fn) {
  return getDb().transaction(fn).immediate();
}

export function attempt(fn) {
  const db = getDb();
  db.exec('SAVEPOINT idle_command');
  try {
    return fn();
  } catch (error) {
    db.exec('ROLLBACK TO idle_command');
    throw error;
  } finally {
    db.exec('RELEASE idle_command');
  }
}

export function oldRosters() {
  return all("SELECT user_id, state FROM idle_accounts WHERE json_array_length(state,'$.heroes') > 3");
}

export function account(id) {
  return one(`SELECT a.*, substr(u.display_name,1,16) AS name
    FROM idle_accounts a JOIN users u ON u.id=a.user_id WHERE a.user_id=?`, id);
}

export function create(id, test, state, profile, seen) {
  run('INSERT INTO idle_accounts(user_id,test,state,profile,seen) VALUES(?,?,?,?,?)',
    id, test, JSON.stringify(state), JSON.stringify(profile), seen);
}

export function save(id, state, profile, seen = null) {
  run('UPDATE idle_accounts SET state=?, profile=?, seen=coalesce(?,seen) WHERE user_id=?',
    JSON.stringify(state), JSON.stringify(profile), seen, id);
}

export function notify(id, notice) {
  run('UPDATE idle_accounts SET notice=? WHERE user_id=?', JSON.stringify(notice), id);
}

export function receipt(id, key) {
  return one('SELECT command,result FROM idle_receipts WHERE user_id=? AND request_id=?', id, key);
}

export function record(id, key, command, result) {
  run('INSERT INTO idle_receipts VALUES(?,?,?,?)', id, key, command, JSON.stringify(result));
}

export function players(test, ids) {
  // 仅操作当事人时按主键读取。其余玩家的整套装备无需为组队或消息写入反序列化。
  const filter = ids ? ' AND a.user_id IN (' + ids.map(() => '?').join(',') + ')' : '';
  return all(`SELECT a.user_id AS id, substr(u.display_name,1,16) AS name, a.profile, a.seen,
      a.day, a.runs, a.wins, m.guild_id AS guild
    FROM idle_accounts a JOIN users u ON u.id=a.user_id
    LEFT JOIN idle_members m ON m.user_id=a.user_id WHERE a.test=?` + filter, test, ...(ids || []));
}

export function marketNames(test, id) {
  return all(`SELECT a.user_id AS id, substr(u.display_name,1,16) AS name
    FROM idle_accounts a JOIN users u ON u.id=a.user_id
    WHERE a.test=? AND a.user_id IN (SELECT DISTINCT seller FROM idle_market UNION SELECT ?)`, test, id);
}

export function arenaWin(id) {
  run('UPDATE idle_accounts SET wins=wins+1 WHERE user_id=?', id);
}

export function friends(id) {
  return all('SELECT * FROM idle_friends WHERE sender=? OR receiver=?', id, id);
}

export function requestFriend(sender, receiver) {
  run('INSERT INTO idle_friends(sender,receiver) VALUES(?,?)', sender, receiver);
}

export function acceptFriend(sender, receiver) {
  run('UPDATE idle_friends SET accepted=1 WHERE sender=? AND receiver=?', sender, receiver);
}

export function removeFriend(id, other) {
  run('DELETE FROM idle_friends WHERE (sender=? AND receiver=?) OR (receiver=? AND sender=?)', id, other, id, other);
}

export function guilds(test) {
  return all(`SELECT g.id,g.name,(SELECT user_id FROM idle_members
    WHERE guild_id=g.id ORDER BY id LIMIT 1) AS leader FROM idle_guilds g WHERE test=?`, test);
}

export function createGuild(name, test) {
  return Number(run('INSERT INTO idle_guilds(name,test) VALUES(?,?)', name, test).lastInsertRowid);
}

export function joinGuild(id, guild) {
  run('INSERT INTO idle_members(user_id,guild_id) VALUES(?,?)', id, guild);
}

export function leaveGuild(id, guild) {
  run('DELETE FROM idle_members WHERE user_id=?', id);
  run('DELETE FROM idle_guilds WHERE id=? AND NOT EXISTS (SELECT 1 FROM idle_members WHERE guild_id=?)',
    guild, guild);
}

export function chat(id, guild, test) {
  const read = (channel, filter, ...args) => all(`SELECT id, sender AS "from", recipient AS "to", channel, text, at
    FROM idle_chat WHERE test=? AND channel=? AND ${filter} ORDER BY id DESC LIMIT 60`, test, channel, ...args);
  return [
    ...read('world', '1'),
    ...read('dm', '(recipient=? OR sender=?)', id, id),
    ...(guild ? read('guild', 'guild_id=?', guild) : []),
  ].sort((a, b) => a.id - b.id);
}

export function send(sender, recipient, guild, test, channel, text, at) {
  run('INSERT INTO idle_chat(sender,recipient,guild_id,test,channel,text,at) VALUES(?,?,?,?,?,?,?)',
    sender, recipient, guild, test, channel, text, at);
}

export function expire(now) {
  run('DELETE FROM idle_invites WHERE expires<=?', now);
}

export function invites(id) {
  return all(`SELECT id,sender AS "from",receiver AS "to",boss,accepted,expires
    FROM idle_invites WHERE sender=? OR receiver=? ORDER BY id`, id, id)
    .map(row => ({ ...row, accepted: Boolean(row.accepted) }));
}

export function invite(sender, receiver, boss, expires) {
  run('INSERT INTO idle_invites(sender,receiver,boss,expires) VALUES(?,?,?,?)', sender, receiver, boss, expires);
}

export function accept(id) {
  run('UPDATE idle_invites SET accepted=1 WHERE id=?', id);
}

export function reject(id) {
  run('DELETE FROM idle_invites WHERE id=?', id);
}

export function disband(sender, boss) {
  run('DELETE FROM idle_invites WHERE sender=? AND boss=?', sender, boss);
}

export function clearSpentInvites(id, boss) {
  run('DELETE FROM idle_invites WHERE boss=? AND (sender=? OR receiver=?)', boss, id, id);
}

export function saveRuns(id, day, runs) {
  run('UPDATE idle_accounts SET day=?, runs=? WHERE user_id=?', day, JSON.stringify(runs), id);
}

export function market(test) {
  return all(`SELECT m.* FROM idle_market m JOIN idle_accounts a ON a.user_id=m.seller
    WHERE a.test=? ORDER BY m.id DESC`, test);
}

export function order(id, test) {
  return one(`SELECT m.* FROM idle_market m JOIN idle_accounts a ON a.user_id=m.seller
    WHERE m.id=? AND a.test=?`, id, test);
}

export function list(id, item, price, currency) {
  run('INSERT INTO idle_market(seller,item,price,currency) VALUES(?,?,?,?)', id, JSON.stringify(item), price, currency);
}

export function unlist(id) {
  run('DELETE FROM idle_market WHERE id=?', id);
}
