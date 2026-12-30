// 在已启动的本机双服上验证发布资源。只请求公开静态文件和健康检查，不写入账号。
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const publicDir = new URL('../apps/client/public/', import.meta.url);
const files = ['idle/', 'assets/gear/', 'assets/wardrobe/'].flatMap(dir =>
  readdirSync(new URL(dir, publicDir)).map(file => dir + file));
const type = { webp:'image/webp', svg:'image/svg+xml', wav:'audio/', json:'application/json' };
for (const port of [3001, 3101]) {
  const speed = 1;
  const root = 'http://127.0.0.1:' + port + '/';
  const status = await (await fetch(root + 'api/health')).json();
  assert.ok(status.ok);
  assert.equal(status.gameSpeed, speed);
  assert.equal(status.maxGameSpeed, 37);
  const page = await (await fetch(root + 'idle.html')).text();
  assert.equal(page, readFileSync(new URL('../apps/client/dist/idle.html', import.meta.url), 'utf8'));
  const linked = Array.from(page.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g), match => match[1]);
  assert.ok(linked.some(x => x.endsWith('.js')) && linked.some(x => x.endsWith('.css')));
  for (const asset of linked) {
    const response = await fetch(new URL(asset, root));
    assert.ok(response.ok, asset);
    assert.ok(Buffer.from(await response.arrayBuffer()).equals(
      readFileSync(new URL('../apps/client/dist' + asset, import.meta.url))), asset);
  }
  let bytes = 0;
  for (const file of files) {
    const response = await fetch(root + file);
    assert.equal(response.status, 200, file);
    assert.ok(response.headers.get('content-type').startsWith(type[file.split('.').at(-1)]), file);
    const body = Buffer.from(await response.arrayBuffer());
    assert.ok(body.length && body.equals(readFileSync(new URL(file, publicDir))), file);
    bytes += body.length;
  }
  console.log(port + ' 端口 · 挂机倍率 ' + speed + ' · 入口及 ' + linked.length +
    ' 份脚本与样式通过 · ' + files.length + ' 份资源与清单逐字节一致 · ' + bytes + ' 字节');
}
