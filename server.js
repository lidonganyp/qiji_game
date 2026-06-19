const express = require('express');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3001;
const JWT_SECRET = 'xuantie-zhanji-secret-key-2026';

// Database setup
const db = new Database(path.join(__dirname, 'game.db'));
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
`);

// Middleware
app.use(cors());
app.use(express.json({ limit: '5mb' }));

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

// ========== Auth Routes ==========

// Register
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

// Login
app.post('/api/login', (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: '请输入用户名和密码' });

    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!user) return res.status(401).json({ error: '用户名或密码错误' });

    if (!bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    db.prepare('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?').run(user.id);
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, userId: user.id, username: user.username, displayName: user.display_name });
  } catch (e) {
    res.status(500).json({ error: '登录失败' });
  }
});

// ========== Game Save Routes ==========

// Save game
app.post('/api/save', authMiddleware, (req, res) => {
  try {
    const { saveData } = req.body;
    const data = typeof saveData === 'string' ? JSON.parse(saveData) : saveData;

    db.prepare(`
      INSERT INTO game_saves (user_id, save_data, power, level, forge_layer, total_kills, rebirth, gold, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(user_id) DO UPDATE SET
        save_data = excluded.save_data,
        power = excluded.power,
        level = excluded.level,
        forge_layer = excluded.forge_layer,
        total_kills = excluded.total_kills,
        rebirth = excluded.rebirth,
        gold = excluded.gold,
        updated_at = CURRENT_TIMESTAMP
    `).run(
      req.userId,
      JSON.stringify(data),
      data.power || 0,
      data.level || 1,
      data.forgeLayer || 1,
      data.totalKills || 0,
      data.rebirth || 0,
      data.gold || 0
    );

    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: '保存失败' });
  }
});

// Load game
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

// Get leaderboard
app.get('/api/leaderboard', (req, res) => {
  try {
    const { type = 'power', limit = 50 } = req.query;
    const validTypes = { power: 'power', level: 'level', layer: 'forge_layer', kills: 'total_kills' };
    const sortCol = validTypes[type] || 'power';

    const rows = db.prepare(`
      SELECT u.username, u.display_name, s.power, s.level, s.forge_layer, s.total_kills, s.rebirth, s.gold
      FROM game_saves s
      JOIN users u ON s.user_id = u.id
      ORDER BY s.${sortCol} DESC
      LIMIT ?
    `).all(parseInt(limit));

    res.json({ leaderboard: rows });
  } catch (e) {
    res.status(500).json({ error: '获取排行榜失败' });
  }
});

// Get user rank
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

// Get user profile
app.get('/api/profile', authMiddleware, (req, res) => {
  try {
    const user = db.prepare('SELECT id, username, display_name, created_at, last_login FROM users WHERE id = ?').get(req.userId);
    const save = db.prepare('SELECT power, level, forge_layer, total_kills, rebirth FROM game_saves WHERE user_id = ?').get(req.userId);
    res.json({ user, save });
  } catch (e) {
    res.status(500).json({ error: '获取用户信息失败' });
  }
});

// Static files
app.use(express.static(path.join(__dirname, 'client/build/mvp-demo')));

// Start server
app.listen(PORT, () => {
  console.log(`Game server running at http://localhost:${PORT}`);
});
