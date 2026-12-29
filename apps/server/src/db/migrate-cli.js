import { DB_PATH } from '../config.js';
import { initDb, closeDb } from './index.js';

const db = initDb(DB_PATH);
const version = db.pragma('user_version', { simple: true });
console.log(`[db] 迁移完成，user_version=${version}，path=${DB_PATH}`);
closeDb();
