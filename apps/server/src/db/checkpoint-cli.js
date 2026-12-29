import { DB_PATH } from '../config.js';
import { initDb, checkpoint, walSize, closeDb } from './index.js';

initDb(DB_PATH);
const before = walSize();
checkpoint(true);
const after = walSize();
console.log(`[db] WAL checkpoint 完成：${before} → ${after} 字节（${DB_PATH}）`);
closeDb();
