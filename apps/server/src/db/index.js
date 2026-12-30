import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { runMigrations } from './migrations.js';
import { WAL_CHECKPOINT_MS, WAL_MAX_BYTES } from '../config.js';

let db = null;
let checkpointTimer = null;

// 仅在原生扩展缺失或与本机 Node ABI 不符时使用 Node 内置驱动。
// 路径、权限、文件损坏等数据库错误保持原样抛出。
function openDatabase(filename) {
  const require = createRequire(import.meta.url);
  try {
    const Database = require('better-sqlite3');
    return new Database(filename);
  } catch (err) {
    if (!['MODULE_NOT_FOUND', 'ERR_DLOPEN_FAILED'].includes(err.code) && !err.tries) throw err;
    const { DatabaseSync } = require('node:sqlite');
    const sqlite = new DatabaseSync(filename);
    sqlite.exec('PRAGMA busy_timeout = 5000');
    console.warn('[db] 本机无法加载 better-sqlite3，已使用 node:sqlite。');
    return {
      name: filename,
      exec: sql => sqlite.exec(sql),
      prepare: sql => sqlite.prepare(sql),
      close: () => sqlite.close(),
      pragma(sql, { simple } = {}) {
        const rows = sqlite.prepare('PRAGMA ' + sql).all();
        return simple ? Object.values(rows[0] || {})[0] : rows;
      },
      transaction(fn) {
        const run = (...args) => {
          sqlite.exec('BEGIN IMMEDIATE');
          try {
            const result = fn(...args);
            sqlite.exec('COMMIT');
            return result;
          } catch (err) {
            sqlite.exec('ROLLBACK');
            throw err;
          }
        };
        run.immediate = run;
        return run;
      },
    };
  }
}

/** 初始化单例：WAL + NORMAL 同步 + 迁移 + 定时 checkpoint */
export function initDb(dbPath) {
  if (db) return db;
  const dir = path.dirname(dbPath);
  if (dir && dir !== '.' && !fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  db = openDatabase(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('foreign_keys = ON');
  const applied = runMigrations(db);
  if (applied.length) console.log(`[db] 已应用迁移：${applied.join(', ')}`);
  startCheckpointTimer();
  return db;
}

export function getDb() {
  if (!db) throw new Error('数据库尚未初始化');
  return db;
}

export function closeDb() {
  if (checkpointTimer) clearInterval(checkpointTimer);
  checkpointTimer = null;
  if (db) {
    try { checkpoint(true); } catch { /* 忽略关闭期错误 */ }
    db.close();
    db = null;
  }
}

/** WAL 大小（字节），无 WAL 文件时返回 0 */
export function walSize() {
  const p = `${getDb().name}-wal`;
  try {
    return fs.statSync(p).size;
  } catch {
    return 0;
  }
}

/** WAL checkpoint：TRUNCATE 会清空 WAL 文件（运维 / 退出前调用） */
export function checkpoint(truncate = true) {
  const database = getDb();
  if (truncate) database.pragma('wal_checkpoint(TRUNCATE)');
  else database.pragma('wal_checkpoint(PASSIVE)');
}

function startCheckpointTimer() {
  if (checkpointTimer) return;
  checkpointTimer = setInterval(() => {
    try {
      if (walSize() > WAL_MAX_BYTES) checkpoint(true);
      else checkpoint(false);
    } catch (err) {
      console.warn('[db] checkpoint 失败：', err.message);
    }
  }, WAL_CHECKPOINT_MS);
  checkpointTimer.unref?.();
}
