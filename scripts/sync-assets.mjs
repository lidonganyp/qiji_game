/**
 * 素材同步：Tiled 地图以 packages/shared/assets/maps 为唯一源，构建前复制到客户端 public。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'packages', 'shared', 'assets', 'maps');
const dstDir = path.join(root, 'apps', 'client', 'public', 'assets', 'maps');

if (!fs.existsSync(srcDir)) {
  console.error(`[assets] 地图目录不存在：${srcDir}`);
  process.exit(1);
}
fs.mkdirSync(dstDir, { recursive: true });

let count = 0;
for (const file of fs.readdirSync(srcDir)) {
  const src = path.join(srcDir, file);
  if (!fs.statSync(src).isFile()) continue;
  fs.copyFileSync(src, path.join(dstDir, file));
  count += 1;
}
console.log(`[assets] 已同步 ${count} 个地图文件 → ${path.relative(root, dstDir)}`);
