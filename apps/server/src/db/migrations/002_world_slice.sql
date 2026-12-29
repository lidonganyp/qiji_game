-- 002 世界切片增量（architecture-v2.md §6.1）
-- 幂等：runner 对 "duplicate column name" 错误静默跳过，可安全重复执行。

ALTER TABLE users ADD COLUMN is_guest INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN guest_key TEXT;

ALTER TABLE game_saves ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE game_saves ADD COLUMN map_id TEXT;
ALTER TABLE game_saves ADD COLUMN pos_x REAL;
ALTER TABLE game_saves ADD COLUMN pos_y REAL;

CREATE INDEX IF NOT EXISTS idx_presence_online ON player_presence(online);
