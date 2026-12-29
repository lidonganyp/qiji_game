import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REALTIME } from '@qiji/shared/config/constants.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** 仓库根目录（apps/server/src → ../../..） */
export const ROOT = path.resolve(__dirname, '..', '..', '..');

export const PORT = Number(process.env.PORT) || 3001;

/** 数据库文件：测试用 DB_PATH 指向临时库，避免污染本地 game.db */
export const DB_PATH = process.env.DB_PATH || path.join(ROOT, 'game.db');

export const JWT_SECRET = process.env.JWT_SECRET || '';

export const TICK_HZ = Number(process.env.TICK_HZ) || REALTIME.TICK_HZ;
export const TICK_MS = Math.round(1000 / TICK_HZ);
export const MOVE_BROADCAST_MS = Math.round(1000 / REALTIME.MOVE_BROADCAST_HZ);
export const SAVE_INTERVAL_MS = Number(process.env.SAVE_INTERVAL_MS) || REALTIME.SAVE_INTERVAL_MS;

/** 断线保留实体的宽限期（默认 90s；e2e 可缩短以验证"超时回出生点"） */
export const RECONNECT_GRACE_MS = Number(process.env.RECONNECT_GRACE_MS) || REALTIME.RECONNECT_GRACE_MS;

export const MAP_ID = process.env.MAP_ID || 'map_brave_forest';
export const MAP_PATH = path.join(ROOT, 'packages', 'shared', 'assets', 'maps', `${MAP_ID}.json`);

/** 新客户端构建产物（服务端托管）；旧客户端产物仅作为回归兜底 */
export const CLIENT_DIST = process.env.CLIENT_DIST || path.join(ROOT, 'apps', 'client', 'dist');
export const LEGACY_DIST = process.env.LEGACY_DIST || path.join(ROOT, 'apps', 'client-legacy', 'dist');

export const RATE_LIMIT_DISABLED = process.env.RATE_LIMIT_DISABLED === '1';

export const WAL_CHECKPOINT_MS = REALTIME.WAL_CHECKPOINT_MS;
export const WAL_MAX_BYTES = REALTIME.WAL_MAX_BYTES;

export const GUEST_DISPLAY_PREFIX = '侠客';
