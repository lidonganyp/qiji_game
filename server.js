const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
const PORT = Number(process.env.PORT) || 3001;

// 密钥只从环境变量读取，仓库不保存真实密钥（示例值见 .env.example）
let JWT_SECRET = process.env.JWT_SECRET || '';
if (!JWT_SECRET) {
  JWT_SECRET = crypto.randomBytes(32).toString('hex');
  console.warn('[security] 缺少 JWT_SECRET 环境变量，已使用进程内临时密钥；重启后所有 token 失效。');
  console.warn('[security] 启动前请设置：PowerShell  $env:JWT_SECRET="<your-secret>"；示例见 .env.example');
}

// Database setup（测试可用 DB_PATH 指向临时库，避免污染本地 game.db）
const db = new Database(process.env.DB_PATH || path.join(__dirname, 'game.db'));
db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    display_name TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS game_saves (
    user_id INTEGER PRIMARY KEY,
    save_data TEXT NOT NULL,
    power INTEGER DEFAULT 0,
    level INTEGER DEFAULT 1,
    forge_layer INTEGER DEFAULT 1,
    total_kills INTEGER DEFAULT 0,
    rebirth INTEGER DEFAULT 0,
    gold INTEGER DEFAULT 0,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE INDEX IF NOT EXISTS idx_saves_power ON game_saves(power DESC);
  CREATE INDEX IF NOT EXISTS idx_saves_layer ON game_saves(forge_layer DESC);
  CREATE INDEX IF NOT EXISTS idx_saves_level ON game_saves(level DESC);

  -- 玩家在线状态
  CREATE TABLE IF NOT EXISTS player_presence (
    user_id INTEGER PRIMARY KEY,
    online INTEGER DEFAULT 0,
    current_map TEXT DEFAULT 'main',
    last_heartbeat DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  -- 队伍
  CREATE TABLE IF NOT EXISTS teams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    leader_id INTEGER NOT NULL,
    name TEXT DEFAULT '',
    max_members INTEGER DEFAULT 4,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (leader_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS team_members (
    team_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    role TEXT DEFAULT 'member',
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (team_id, user_id),
    FOREIGN KEY (team_id) REFERENCES teams(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  -- 交易
  CREATE TABLE IF NOT EXISTS trades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER NOT NULL,
    receiver_id INTEGER NOT NULL,
    status TEXT DEFAULT 'pending',
    sender_items TEXT DEFAULT '[]',
    sender_gold INTEGER DEFAULT 0,
    receiver_items TEXT DEFAULT '[]',
    receiver_gold INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    FOREIGN KEY (sender_id) REFERENCES users(id),
    FOREIGN KEY (receiver_id) REFERENCES users(id)
  );

  -- 通知
  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    payload TEXT DEFAULT '{}',
    read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id, read);

  -- 聊天消息
  CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    message TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE INDEX IF NOT EXISTS idx_chat_created ON chat_messages(created_at DESC);
`);

// Middleware
app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  message: { error: '请求过于频繁，请稍后再试' },
});
app.use('/api/', apiLimiter);

// Auth middleware
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: '未登录' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (e) {
    return res.status(401).json({ error: '登录已过期' });
  }
}

// ========== Socket.IO ==========
const onlineUsers = new Map(); // socketId -> userId

io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('未登录'));
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    socket.userId = decoded.userId;
    next();
  } catch (e) {
    next(new Error('登录已过期'));
  }
});

io.on('connection', (socket) => {
  const userId = socket.userId;
  onlineUsers.set(socket.id, userId);

  // 更新在线状态
  db.prepare(`INSERT INTO player_presence (user_id, online, last_heartbeat)
    VALUES (?, 1, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id) DO UPDATE SET online=1, last_heartbeat=CURRENT_TIMESTAMP`).run(userId);

  // 广播在线人数
  io.emit('online:count', onlineUsers.size);

  // 心跳
  socket.on('heartbeat', (data) => {
    db.prepare(`UPDATE player_presence SET last_heartbeat=CURRENT_TIMESTAMP, current_map=? WHERE user_id=?`)
      .run(data?.map || 'main', userId);
  });

  // 获取在线玩家
  socket.on('players:online', (callback) => {
    const rows = db.prepare(`
      SELECT u.id, u.display_name, u.username, p.current_map, p.last_heartbeat,
             COALESCE(s.level, 1) as level, COALESCE(s.power, 0) as power
      FROM player_presence p
      JOIN users u ON p.user_id = u.id
      LEFT JOIN game_saves s ON s.user_id = u.id
      WHERE p.online = 1
      ORDER BY s.power DESC
      LIMIT 50
    `).all();
    if (callback) callback(rows);
  });

  // 组队
  socket.on('team:create', (data, callback) => {
    try {
      const result = db.prepare('INSERT INTO teams (leader_id, name) VALUES (?, ?)').run(userId, data?.name || '队伍');
      db.prepare('INSERT INTO team_members (team_id, user_id, role) VALUES (?, ?, ?)').run(result.lastInsertRowid, userId, 'leader');
      if (callback) callback({ success: true, teamId: result.lastInsertRowid });
    } catch (e) {
      if (callback) callback({ error: '创建队伍失败' });
    }
  });

  socket.on('team:join', (data, callback) => {
    try {
      const members = db.prepare('SELECT COUNT(*) as count FROM team_members WHERE team_id=?').get(data.teamId);
      const team = db.prepare('SELECT max_members FROM teams WHERE id=?').get(data.teamId);
      if (!team) return callback?.({ error: '队伍不存在' });
      if (members.count >= team.max_members) return callback?.({ error: '队伍已满' });
      db.prepare('INSERT OR IGNORE INTO team_members (team_id, user_id) VALUES (?, ?)').run(data.teamId, userId);
      callback?.({ success: true });
    } catch (e) {
      callback?.({ error: '加入失败' });
    }
  });

  socket.on('team:leave', (callback) => {
    db.prepare('DELETE FROM team_members WHERE user_id=?').run(userId);
    callback?.({ success: true });
  });

  socket.on('team:info', (callback) => {
    const member = db.prepare('SELECT team_id FROM team_members WHERE user_id=?').get(userId);
    if (!member) return callback?.({ team: null });
    const team = db.prepare('SELECT * FROM teams WHERE id=?').get(member.team_id);
    const members = db.prepare(`
      SELECT u.id, u.display_name, tm.role, COALESCE(s.level, 1) as level, COALESCE(s.power, 0) as power
      FROM team_members tm JOIN users u ON tm.user_id = u.id
      LEFT JOIN game_saves s ON s.user_id = u.id
      WHERE tm.team_id=?
    `).all(member.team_id);
    callback?.({ team, members });
  });

  // 交易
  socket.on('trade:propose', (data, callback) => {
    try {
      const result = db.prepare(`INSERT INTO trades (sender_id, receiver_id, sender_items, sender_gold)
        VALUES (?, ?, ?, ?)`).run(userId, data.receiverId, JSON.stringify(data.items || []), data.gold || 0);
      // 通知接收方
      db.prepare('INSERT INTO notifications (user_id, type, payload) VALUES (?, ?, ?)')
        .run(data.receiverId, 'trade_request', JSON.stringify({ tradeId: result.lastInsertRowid, from: userId }));
      io.emit(`user:${data.receiverId}:notification`, { type: 'trade_request', tradeId: result.lastInsertRowid });
      callback?.({ success: true, tradeId: result.lastInsertRowid });
    } catch (e) {
      callback?.({ error: '发起交易失败' });
    }
  });

  socket.on('trade:accept', (data, callback) => {
    try {
      const trade = db.prepare('SELECT * FROM trades WHERE id=? AND receiver_id=? AND status=?').get(data.tradeId, userId, 'pending');
      if (!trade) return callback?.({ error: '交易不存在' });
      db.prepare('UPDATE trades SET status=?, completed_at=CURRENT_TIMESTAMP WHERE id=?').run('completed', data.tradeId);
      callback?.({ success: true });
    } catch (e) {
      callback?.({ error: '接受交易失败' });
    }
  });

  socket.on('trade:reject', (data, callback) => {
    db.prepare('UPDATE trades SET status=? WHERE id=? AND receiver_id=?').run('rejected', data.tradeId, userId);
    callback?.({ success: true });
  });

  socket.on('trade:list', (callback) => {
    const trades = db.prepare(`
      SELECT t.*, u1.display_name as sender_name, u2.display_name as receiver_name
      FROM trades t
      JOIN users u1 ON t.sender_id = u1.id
      JOIN users u2 ON t.receiver_id = u2.id
      WHERE (t.sender_id=? OR t.receiver_id=?) AND t.status='pending'
      ORDER BY t.created_at DESC
    `).all(userId, userId);
    callback?.(trades);
  });

  // 通知
  socket.on('notifications:list', (callback) => {
    const notifs = db.prepare('SELECT * FROM notifications WHERE user_id=? AND read=0 ORDER BY created_at DESC LIMIT 20').all(userId);
    callback?.(notifs);
  });

  socket.on('notifications:read', (data) => {
    db.prepare('UPDATE notifications SET read=1 WHERE user_id=? AND id<=?').run(userId, data?.lastId || 999999);
  });

  // 断开连接
  socket.on('disconnect', () => {
    onlineUsers.delete(socket.id);
    // 检查该用户是否还有其他连接
    const hasOther = [...onlineUsers.values()].includes(userId);
    if (!hasOther) {
      db.prepare('UPDATE player_presence SET online=0 WHERE user_id=?').run(userId);
    }
    io.emit('online:count', onlineUsers.size);
  });
});

// ========== Auth Routes ==========

app.post('/api/register', (req, res) => {
  try {
    const { username, password, displayName } = req.body;
    if (!username || !password) return res.status(400).json({ error: '用户名和密码不能为空' });
    if (username.length < 3 || username.length > 16) return res.status(400).json({ error: '用户名3-16个字符' });
    if (password.length < 6) return res.status(400).json({ error: '密码至少6个字符' });
    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existing) return res.status(400).json({ error: '用户名已存在' });
    const hash = bcrypt.hashSync(password, 10);
    const result = db.prepare('INSERT INTO users (username, password_hash, display_name) VALUES (?, ?, ?)').run(
      username, hash, displayName || username
    );
    const token = jwt.sign({ userId: result.lastInsertRowid }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, userId: result.lastInsertRowid, username, displayName: displayName || username });
  } catch (e) {
    res.status(500).json({ error: '注册失败' });
  }
});

app.post('/api/login', (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: '请输入用户名和密码' });
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!user) return res.status(401).json({ error: '用户名或密码错误' });
    if (!bcrypt.compareSync(password, user.password_hash)) return res.status(401).json({ error: '用户名或密码错误' });
    db.prepare('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?').run(user.id);
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, userId: user.id, username: user.username, displayName: user.display_name });
  } catch (e) {
    res.status(500).json({ error: '登录失败' });
  }
});

// ========== Game Save Routes ==========

// ===== 服务端权威口径（docs/02 §4.2 / §4.3 / §24.1，裁定见 docs/10 D16）=====
// 数值实现与客户端共用 client/src/config/balance.mjs 与 config/data.js，避免两端口径漂移。
// 客户端上报的等级、五维、战力、经济、掉落结果都在这里按公式重算/校验；
// 明显不可能的值直接 400 拒绝，不做静默截断（否则伪造值会以"合法化"后的形式入库并上榜）。
const { computeStats, computePower } = require('./client/src/config/balance.mjs');
const {
  CLASS_BASE, CONSUMABLES, PETS, MOUNTS, REBIRTH_STAGES, EQUIP_SLOTS, CONSTRUCTION_CHOICES,
} = require('./client/src/config/data.js');

const LEVEL_CAP = 600; // docs/02 §6.1：四转毕业区 450-600
const LEVEL_START = 1;
const MAX_ITEM_POWER = 6000;   // 最高档 basePower 650 × 淬炼上限 450% 的宽松上界
const MAX_EQUIPMENT = EQUIP_SLOTS.length;
const MAX_INVENTORY = 200;
const ECON_LIMITS = {
  gold: 1e9, jade: 1e7, refineStones: 1e7, elementStones: 1e7, petFood: 1e6,
  soulStoneShards: 1e7, soulStones: 1e7, skyStoneShards: 1e7, skyStones: 1e7,
  lingyunShards: 1e7, lingyunStones: 1e6, wingFeathers: 1e6, tribulationPills: 1e5,
};
const ATTR_KEYS = ['str', 'int', 'agi', 'vit', 'spi'];
const QUALITY_WHITELIST = new Set(['white', 'green', 'blue', 'purple', 'orange']);
const SLOT_WHITELIST = new Set(EQUIP_SLOTS);
const PET_IDS = new Set(PETS.map(p => p.id));
const MOUNT_IDS = new Set(MOUNTS.map(m => m.id));
const CONSUMABLE_IDS = new Set(Object.keys(CONSUMABLES));
const CONSTRUCTION_IDS = new Set(CONSTRUCTION_CHOICES.map(c => c.id));
const BUILD_FIELD_CAPS = {};
CONSTRUCTION_CHOICES.forEach(c => {
  BUILD_FIELD_CAPS[c.effectField] = Math.max(BUILD_FIELD_CAPS[c.effectField] || 0, c.maxCap);
});

function saveError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

/** 读取整数：缺省用 fallback；存在但非整数/越界 → 拒绝（不做钳制） */
function requireInt(value, code, min, max, fallback) {
  if (value === undefined || value === null) return fallback;
  const n = Number(value);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < min || n > max) {
    throw saveError(code, `字段取值非法（允许 ${min}~${max}）`);
  }
  return n;
}

/** 读取小数：缺省用 fallback；存在但越界 → 拒绝 */
function requireNum(value, code, min, max, fallback) {
  if (value === undefined || value === null) return fallback;
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) {
    throw saveError(code, `字段取值非法（允许 ${min}~${max}）`);
  }
  return n;
}

/** 校验单件装备（掉落结果） */
function validateItem(item, index) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} 不是对象`);
  }
  if (typeof item.name !== 'string' || item.name.length === 0 || item.name.length > 40) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} 名称非法`);
  }
  if (!SLOT_WHITELIST.has(item.slot)) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} 槽位非法：${item.slot}`);
  }
  if (!QUALITY_WHITELIST.has(item.quality)) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} 品质非法：${item.quality}`);
  }
  const power = Number(item.power ?? item.basePower ?? 0);
  if (!Number.isFinite(power) || power < 0 || power > MAX_ITEM_POWER) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} 战力超出合理范围：${power}`);
  }
  const affixes = item.affixes;
  if (affixes !== undefined && (!Array.isArray(affixes) || affixes.length > 6 ||
      affixes.some(a => typeof a !== 'string' || a.length > 32))) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} 词条非法`);
  }
  const refineLevel = item.refineLevel;
  if (refineLevel !== undefined && (!Number.isInteger(refineLevel) || refineLevel < 0 || refineLevel > 15)) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `装备/道具 #${index} 淬炼等级非法`);
  }
  return item;
}

/**
 * 存档权威校验：校验结构 / 等级 / 五维 / 经济 / 掉落结果 / 宠物翅膀坐骑 / 构筑，并重算战力。
 * 返回 { data, power, level, forgeLayer, totalKills, rebirth, gold } 或抛出带 code 的错误。
 */
function validateSaveData(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw saveError('ERR_SAVE_FORMAT', '存档必须是对象');
  }
  let json;
  try {
    json = JSON.stringify(raw);
  } catch (e) {
    throw saveError('ERR_SAVE_FORMAT', '存档无法序列化');
  }
  if (!json || json.length > 512 * 1024) {
    throw saveError('ERR_SAVE_TOO_LARGE', '存档超过 512KB');
  }

  const level = requireInt(raw.level, 'ERR_SAVE_LEVEL_INVALID', LEVEL_START, LEVEL_CAP, 1);
  const classId = raw.classId;
  const cfg = CLASS_BASE[classId];
  if (!cfg) throw saveError('ERR_SAVE_CLASS_INVALID', `职业非法：${classId}`);

  // 转生：次数与属性点必须与 docs/02 §6.1 奖励一致
  const rebirth = requireInt(raw.rebirth, 'ERR_SAVE_VALUE_INVALID', 0, REBIRTH_STAGES.length, 0);
  const rebirthPoints = REBIRTH_STAGES
    .filter(s => s.rebirth <= rebirth)
    .reduce((sum, s) => sum + s.points, 0);
  const bonusRaw = (raw.rebirthAttrBonus && typeof raw.rebirthAttrBonus === 'object') ? raw.rebirthAttrBonus : {};
  const rebirthAttrBonus = {};
  let bonusSum = 0;
  ATTR_KEYS.forEach(k => {
    const v = requireInt(bonusRaw[k], 'ERR_SAVE_ATTR_INVALID', 0, rebirthPoints, 0);
    rebirthAttrBonus[k] = v;
    bonusSum += v;
  });
  if (bonusSum > rebirthPoints) {
    throw saveError('ERR_SAVE_ATTR_INVALID', `转生属性点分配 ${bonusSum} 超过上限 ${rebirthPoints}`);
  }
  // 客户端上报的"属性点总额"只用于界面显示剩余点数，不得超过阶次奖励（缺省按权威值）
  const rebirthPointsTotal = requireInt(
    raw.rebirthPointsTotal, 'ERR_SAVE_VALUE_INVALID', 0, rebirthPoints, rebirthPoints
  );

  const attrs = raw.attrs;
  if (!attrs || typeof attrs !== 'object' || Array.isArray(attrs)) {
    throw saveError('ERR_SAVE_ATTR_INVALID', '五维数据缺失');
  }
  const growth = cfg.growth;
  const cleanAttrs = {};
  ATTR_KEYS.forEach(k => {
    const expected = cfg.attrs[k] + growth[k] * (level - 1) + rebirthAttrBonus[k];
    const v = Number(attrs[k]);
    if (!Number.isFinite(v) || v < 0 || v > expected + Math.max(10, expected * 0.05)) {
      throw saveError('ERR_SAVE_ATTR_INVALID', `五维 ${k}=${attrs[k]} 超出等级 ${level} 的合理上限`);
    }
    cleanAttrs[k] = v;
  });

  const expectedHp = cfg.hp + growth.hp * (level - 1);
  const expectedQi = cfg.qi + growth.qi * (level - 1);
  const baseMaxHp = requireInt(raw.baseMaxHp, 'ERR_SAVE_ATTR_INVALID', 1, Math.round(expectedHp + Math.max(50, expectedHp * 0.05)), Math.round(expectedHp));
  const baseMaxQi = requireInt(raw.baseMaxQi, 'ERR_SAVE_ATTR_INVALID', 1, Math.round(expectedQi + Math.max(50, expectedQi * 0.05)), Math.round(expectedQi));

  const forgeLayer = requireInt(raw.forgeLayer, 'ERR_SAVE_VALUE_INVALID', 1, 30, 1);
  const totalKills = requireInt(raw.totalKills, 'ERR_SAVE_VALUE_INVALID', 0, 1e8, 0);
  const gold = requireInt(raw.gold, 'ERR_SAVE_VALUE_INVALID', 0, ECON_LIMITS.gold, 0);
  const jade = requireInt(raw.jade, 'ERR_SAVE_VALUE_INVALID', 0, ECON_LIMITS.jade, 0);
  const econ = {};
  Object.keys(ECON_LIMITS).forEach(key => {
    if (key === 'gold' || key === 'jade') return;
    econ[key] = requireInt(raw[key], 'ERR_SAVE_VALUE_INVALID', 0, ECON_LIMITS[key], 0);
  });

  // 装备与背包
  if (raw.equipment !== undefined && (!Array.isArray(raw.equipment) || raw.equipment.length > MAX_EQUIPMENT)) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `装备数量超出上限（${MAX_EQUIPMENT}）`);
  }
  if (raw.inventory !== undefined && (!Array.isArray(raw.inventory) || raw.inventory.length > MAX_INVENTORY)) {
    throw saveError('ERR_SAVE_ITEM_INVALID', `背包数量超出上限（${MAX_INVENTORY}）`);
  }
  const equipment = Array.isArray(raw.equipment) ? raw.equipment : [];
  const inventory = Array.isArray(raw.inventory) ? raw.inventory : [];
  equipment.forEach((it, i) => {
    validateItem(it, i);
    if (it.equipped !== true) {
      throw saveError('ERR_SAVE_ITEM_INVALID', `装备 #${i} 必须是已穿戴状态`);
    }
  });
  inventory.forEach((it, i) => validateItem(it, i));
  const slots = equipment.map(e => e.slot);
  if (new Set(slots).size !== slots.length) {
    throw saveError('ERR_SAVE_ITEM_INVALID', '同一部位存在多件已穿戴装备');
  }

  // 宠物 / 翅膀 / 坐骑
  const ownedPets = Array.isArray(raw.ownedPets) ? raw.ownedPets : [];
  ownedPets.forEach(id => {
    if (!PET_IDS.has(id)) throw saveError('ERR_SAVE_VALUE_INVALID', `宠物非法：${id}`);
  });
  const petId = raw.petId || null;
  if (petId && (!PET_IDS.has(petId) || !ownedPets.includes(petId))) {
    throw saveError('ERR_SAVE_VALUE_INVALID', `出战宠物非法：${petId}`);
  }
  const ownedMounts = Array.isArray(raw.ownedMounts) ? raw.ownedMounts : [];
  ownedMounts.forEach(id => {
    if (!MOUNT_IDS.has(id)) throw saveError('ERR_SAVE_VALUE_INVALID', `坐骑非法：${id}`);
  });
  const mountId = raw.mountId || null;
  if (mountId && (!MOUNT_IDS.has(mountId) || !ownedMounts.includes(mountId))) {
    throw saveError('ERR_SAVE_VALUE_INVALID', `出战坐骑非法：${mountId}`);
  }
  const wingTier = requireInt(raw.wingTier, 'ERR_SAVE_VALUE_INVALID', 0, 4, 0);
  const wingBlessing = requireInt(raw.wingBlessing, 'ERR_SAVE_VALUE_INVALID', 0, 100, 0);

  // 消耗品
  const consumables = {};
  if (raw.consumables !== undefined) {
    if (!raw.consumables || typeof raw.consumables !== 'object' || Array.isArray(raw.consumables)) {
      throw saveError('ERR_SAVE_VALUE_INVALID', '消耗品数据非法');
    }
    Object.entries(raw.consumables).forEach(([id, n]) => {
      if (!CONSUMABLE_IDS.has(id)) throw saveError('ERR_SAVE_VALUE_INVALID', `消耗品非法：${id}`);
      consumables[id] = requireInt(n, 'ERR_SAVE_VALUE_INVALID', 0, 9999, 0);
    });
  }

  // 构筑（当日生效，字段上限来自 CONSTRUCTION_CHOICES.maxCap）
  const buildPatch = {};
  Object.entries(BUILD_FIELD_CAPS).forEach(([field, cap]) => {
    buildPatch[field] = requireNum(raw[field], 'ERR_SAVE_VALUE_INVALID', 0, cap, 0);
  });
  const constructionChoices = Array.isArray(raw.constructionChoices) ? raw.constructionChoices : [];
  constructionChoices.forEach(id => {
    if (!CONSTRUCTION_IDS.has(id)) throw saveError('ERR_SAVE_VALUE_INVALID', `构筑项非法：${id}`);
  });
  if (constructionChoices.length > CONSTRUCTION_CHOICES.length) {
    throw saveError('ERR_SAVE_VALUE_INVALID', '构筑选择数量超出上限');
  }

  // 权威重算（与客户端同一实现）
  const normalized = {
    ...raw,
    level,
    classId,
    attrs: cleanAttrs,
    baseMaxHp,
    baseMaxQi,
    rebirth,
    rebirthAttrBonus,
    rebirthPointsTotal,
    equipment,
    inventory,
    ownedPets,
    petId,
    ownedMounts,
    mountId,
    wingTier,
    wingBlessing,
    consumables,
    constructionChoices,
    ...buildPatch,
  };
  const stats = computeStats(normalized);
  const computedPower = computePower(stats);
  const reportedPower = raw.power === undefined || raw.power === null ? computedPower : Number(raw.power);
  if (!Number.isFinite(reportedPower) || reportedPower < 0 || !Number.isInteger(reportedPower)) {
    throw saveError('ERR_SAVE_POWER_INVALID', '战力必须是非负整数');
  }
  const tolerance = Math.max(100, computedPower * 0.02);
  if (reportedPower > computedPower + tolerance) {
    throw saveError('ERR_SAVE_POWER_MISMATCH', `上报战力 ${reportedPower} 超过按等级/属性重算的上限 ${computedPower}`);
  }

  return {
    data: {
      ...normalized,
      forgeLayer,
      totalKills,
      gold,
      jade,
      ...econ,
      power: computedPower, // 以服务端重算值为准，忽略客户端上报值
    },
    power: computedPower,
    level,
    forgeLayer,
    totalKills,
    rebirth,
    gold,
  };
}

app.post('/api/save', authMiddleware, (req, res) => {
  try {
    let { saveData } = req.body || {};
    if (typeof saveData === 'string') {
      try {
        saveData = JSON.parse(saveData);
      } catch (e) {
        return res.status(400).json({ error: '存档格式错误', code: 'ERR_SAVE_FORMAT' });
      }
    }
    let result;
    try {
      result = validateSaveData(saveData);
    } catch (err) {
      if (err && err.code) return res.status(400).json({ error: err.message, code: err.code });
      throw err;
    }
    const nums = result;
    saveData = result.data;
    db.prepare(`
      INSERT INTO game_saves (user_id, save_data, power, level, forge_layer, total_kills, rebirth, gold, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(user_id) DO UPDATE SET
        save_data = excluded.save_data, power = excluded.power, level = excluded.level,
        forge_layer = excluded.forge_layer, total_kills = excluded.total_kills,
        rebirth = excluded.rebirth, gold = excluded.gold, updated_at = CURRENT_TIMESTAMP
    `).run(req.userId, JSON.stringify(saveData), nums.power, nums.level, nums.forgeLayer, nums.totalKills, nums.rebirth, nums.gold);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: '保存失败' });
  }
});

app.get('/api/load', authMiddleware, (req, res) => {
  try {
    const save = db.prepare('SELECT save_data FROM game_saves WHERE user_id = ?').get(req.userId);
    if (!save) return res.json({ saveData: null });
    res.json({ saveData: JSON.parse(save.save_data) });
  } catch (e) {
    res.status(500).json({ error: '加载失败' });
  }
});

// ========== Leaderboard Routes ==========
// 写入口收敛：game_saves 只有 POST /api/save 一个写入方（已鉴权 + 权威校验），
// 榜单 / 排名 / 玩家资料均为只读查询，避免出现绕过校验的旁路写入。

app.get('/api/leaderboard', authMiddleware, (req, res) => {
  try {
    const { type = 'power', limit = 50 } = req.query;
    const validTypes = { power: 'power', level: 'level', layer: 'forge_layer', kills: 'total_kills' };
    const sortCol = validTypes[type] || 'power';
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 50));
    const rows = db.prepare(`
      SELECT u.id, u.username, u.display_name, s.power, s.level, s.forge_layer, s.total_kills, s.rebirth, s.gold
      FROM game_saves s JOIN users u ON s.user_id = u.id
      ORDER BY s.${sortCol} DESC LIMIT ?
    `).all(parseInt(limit));
    res.json({ leaderboard: rows });
  } catch (e) {
    res.status(500).json({ error: '获取排行榜失败' });
  }
});

app.get('/api/rank', authMiddleware, (req, res) => {
  try {
    const save = db.prepare('SELECT power FROM game_saves WHERE user_id = ?').get(req.userId);
    if (!save) return res.json({ rank: null });
    const rank = db.prepare('SELECT COUNT(*) as count FROM game_saves WHERE power > ?').get(save.power);
    const total = db.prepare('SELECT COUNT(*) as count FROM game_saves').get();
    res.json({ rank: rank.count + 1, total: total.count, power: save.power });
  } catch (e) {
    res.status(500).json({ error: '获取排名失败' });
  }
});

app.get('/api/profile', authMiddleware, (req, res) => {
  try {
    const user = db.prepare('SELECT id, username, display_name, created_at, last_login FROM users WHERE id = ?').get(req.userId);
    const save = db.prepare('SELECT power, level, forge_layer, total_kills, rebirth FROM game_saves WHERE user_id = ?').get(req.userId);
    res.json({ user, save });
  } catch (e) {
    res.status(500).json({ error: '获取用户信息失败' });
  }
});

// 更新昵称（建角时使用；昵称同时存 users.display_name 与存档）
app.patch('/api/profile', authMiddleware, (req, res) => {
  try {
    const raw = req.body && req.body.displayName;
    const name = typeof raw === 'string' ? raw.trim() : '';
    if (name.length < 1 || name.length > 16) {
      return res.status(400).json({ error: '昵称需为 1-16 个字符' });
    }
    db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(name, req.userId);
    res.json({ ok: true, displayName: name });
  } catch (e) {
    res.status(500).json({ error: '更新昵称失败' });
  }
});

// ========== Chat Routes ==========

app.get('/api/chat', authMiddleware, (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 30, 100);
    const messages = db.prepare(`
      SELECT c.id, c.message, c.created_at, u.username, u.display_name
      FROM chat_messages c
      JOIN users u ON c.user_id = u.id
      ORDER BY c.created_at DESC
      LIMIT ?
    `).all(limit);
    res.json({ messages: messages.reverse() });
  } catch (e) {
    res.status(500).json({ error: '获取聊天消息失败' });
  }
});

app.post('/api/chat', authMiddleware, (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) return res.status(400).json({ error: '消息不能为空' });
    if (message.length > 50) return res.status(400).json({ error: '消息不能超过50字' });
    // 频率限制：每用户每3秒最多1条
    const last = db.prepare('SELECT created_at FROM chat_messages WHERE user_id=? ORDER BY created_at DESC LIMIT 1').get(req.userId);
    if (last) {
      const elapsed = (Date.now() - new Date(last.created_at + 'Z').getTime()) / 1000;
      if (elapsed < 3) return res.status(429).json({ error: '发言过于频繁，请稍后再试' });
    }
    const result = db.prepare('INSERT INTO chat_messages (user_id, message) VALUES (?, ?)').run(req.userId, message.trim());
    const user = db.prepare('SELECT username, display_name FROM users WHERE id=?').get(req.userId);
    const newMsg = {
      id: result.lastInsertRowid,
      message: message.trim(),
      created_at: new Date().toISOString(),
      username: user.username,
      display_name: user.display_name,
    };
    // 通过 Socket.IO 广播
    io.emit('chat:message', newMsg);
    res.json({ success: true, message: newMsg });
  } catch (e) {
    res.status(500).json({ error: '发送消息失败' });
  }
});

// ========== Player Info ==========

app.get('/api/player/:id', (req, res) => {
  try {
    const user = db.prepare('SELECT id, username, display_name FROM users WHERE id=?').get(req.params.id);
    if (!user) return res.status(404).json({ error: '玩家不存在' });
    const save = db.prepare('SELECT power, level, forge_layer, total_kills, rebirth, save_data FROM game_saves WHERE user_id=?').get(req.params.id);
    let equipSummary = null;
    if (save?.save_data) {
      try {
        const data = JSON.parse(save.save_data);
        equipSummary = {
          classId: data.classId,
          element: data.element,
          equipment: (data.equipment || []).filter(e => e.equipped).map(e => ({ name: e.name, quality: e.quality, icon: e.icon, slot: e.slot })),
        };
      } catch (e) {}
    }
    res.json({ user, stats: { power: save?.power || 0, level: save?.level || 1, forgeLayer: save?.forge_layer || 1, totalKills: save?.total_kills || 0, rebirth: save?.rebirth || 0 }, equip: equipSummary });
  } catch (e) {
    res.status(500).json({ error: '获取玩家信息失败' });
  }
});

// Static files
app.use(express.static(path.join(__dirname, 'client/dist')));

// Start server
server.listen(PORT, () => {
  console.log(`Game server running at http://localhost:${PORT}`);
  console.log(`Socket.IO enabled`);
});
