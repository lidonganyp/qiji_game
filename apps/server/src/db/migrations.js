import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** 极简迁移 runner：PRAGMA user_version 驱动，按序执行、事务包裹、失败回滚。 */
export function runMigrations(db, dir = path.join(__dirname, 'migrations')) {
  const current = Number(db.pragma('user_version', { simple: true })) || 0;
  const files = fs.readdirSync(dir)
    .filter(f => /^\d{3}_.+\.sql$/.test(f))
    .sort();
  const applied = [];
  for (const file of files) {
    const version = parseInt(file.slice(0, 3), 10);
    if (version <= current) continue;
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.split('\n').every(line => line.trim().startsWith('--') || line.trim() === ''));
    const tx = db.transaction(() => {
      for (const stmt of statements) {
        try {
          db.exec(stmt);
        } catch (err) {
          // 已存在的列/索引视为已应用（幂等 ALTER TABLE）
          if (/duplicate column name|already exists/i.test(err.message)) continue;
          throw err;
        }
      }
      db.pragma(`user_version = ${version}`);
    });
    tx();
    applied.push(file);
  }
  return applied;
}
