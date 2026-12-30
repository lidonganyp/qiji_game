import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { act, fresh, view, drop } from '../../apps/server/src/game/idle.js';
import { closeDb, initDb } from '../../apps/server/src/db/index.js';
import { createUser } from '../../apps/server/src/db/repos/usersRepo.js';
import { idleRequest } from '../../apps/server/src/services/idleService.js';

const root = new URL('../../', import.meta.url);
const media = new URL('apps/client/public/idle/', root);
const client = new URL('apps/client/src/idle/', root);
const source = file => readFileSync(new URL(file, client), 'utf8');
const { base, images, sounds, pcm } = JSON.parse(readFileSync(new URL('manifest.json', media), 'utf8'));
const sheets = Object.entries(images).filter(([, i]) => i.type === 'atlas');
const monsters = sheets.filter(([, i]) => i.stageStart !== undefined).sort(([, a], [, b]) => a.stageStart - b.stageStart);
const ordered = type => Object.entries(images).filter(([, i]) => i.type === type)
  .sort(([, a], [, b]) => a.index - b.index);

test('横屏资源清单双向覆盖发布目录和三处原画，排除旧版图集与原型程序', () => {
  const files = readdirSync(media).filter(f => f !== 'manifest.json');
  assert.deepEqual(files.sort(), [...Object.keys(images), ...Object.keys(sounds)].sort());
  assert.equal(Object.keys(images).length, 61);
  assert.equal(Object.keys(sounds).length, 5);
  const expedition = 'docs/挂机版/远征素材/';
  const originals = ['docs/挂机版/新素材/', 'docs/挂机版/原型/assets/', expedition].flatMap(dir =>
    readdirSync(new URL(dir, root)).filter(f => /\.png$/i.test(f)).map(f => dir + f));
  assert.equal(originals.filter(file => file.startsWith(expedition)).length, 32);
  assert.deepEqual(Object.values(images).map(i => i.source).sort(), originals.sort());
  for (const [file, image] of Object.entries(images)) {
    assert.ok(image.source.endsWith('/' + file.replace(/\.webp$/, '.png')), file);
  }
});

// RIFF 的偶数字节填充不计入块长度。按块读取，避免在压缩内容中误认标记。
function riff(file, type) {
  const buf = readFileSync(new URL(file, media));
  assert.equal(buf.toString('ascii', 0, 4), 'RIFF', file);
  assert.equal(buf.readUInt32LE(4) + 8, buf.length, file);
  assert.equal(buf.toString('ascii', 8, 12), type, file);
  const chunks = {};
  for (let offset = 12; offset < buf.length;) {
    const name = buf.toString('ascii', offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    offset += 8;
    assert.ok(offset + size + (size % 2) <= buf.length, file + ' ' + name);
    chunks[name] = buf.subarray(offset, offset + size);
    offset += size + (size % 2);
  }
  return chunks;
}

test('横屏 WebP 核对 VP8 帧、扩展画布和透明通道，尺寸与原 PNG 一致', () => {
  for (const [file, { width, height, alpha, type, source }] of Object.entries(images)) {
    const png = readFileSync(new URL(source, root));
    assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a', source);
    assert.equal(png.toString('ascii', 12, 16), 'IHDR', source);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [width, height], source);
    assert.equal(png[25], alpha ? 6 : 2, source);
    assert.equal(alpha, type === 'atlas', file);
    const { VP8X, ALPH, 'VP8 ': vp8 } = riff(file, 'WEBP');
    assert.ok(vp8?.length > 10, file);
    assert.equal(vp8.toString('hex', 3, 6), '9d012a', file);
    assert.deepEqual([vp8.readUInt16LE(6) & 0x3fff, vp8.readUInt16LE(8) & 0x3fff], [width, height], file);
    assert.equal(Boolean(VP8X?.[0] & 0x10), alpha, file);
    assert.equal(ALPH?.length > 1, alpha, file);
    if (VP8X) {
      assert.deepEqual([VP8X.readUIntLE(4, 3) + 1, VP8X.readUIntLE(7, 3) + 1], [width, height], file);
    }
  }
});

test('横屏十张透明图集共 96 格，职业、翅膀、宠物和关卡索引匹配实际规则', () => {
  assert.equal(sheets.length, 10);
  let frames = 0;
  for (const [file, sheet] of sheets) {
    const { cells, rows, columns, width, height } = sheet;
    assert.equal(cells.length, rows, file);
    assert.equal(width * rows, height * columns, file);
    for (const row of cells) {
      assert.equal(row.length, columns, file);
      assert.ok(row.every(name => name.trim()), file);
    }
    frames += rows * columns;
  }
  assert.equal(frames, 96);
  const { jobs, cells } = images['party.webp'];
  const unarmed = images['unarmed.webp'];
  assert.deepEqual(unarmed.jobs, jobs);
  assert.deepEqual(unarmed.visibleX, images['party.webp'].visibleX);
  const extras = images['extras.webp'].cells;
  const s = view(fresh(jobs[0], 0));
  assert.deepEqual(jobs, ['剑士', '弓箭手', '魔法师']);
  for (const [i, job] of jobs.entries()) {
    assert.ok(cells[i].every(name => name.startsWith(job)));
    assert.ok(unarmed.cells[i].every(name => name.startsWith(job)));
    assert.ok(extras[2][i].startsWith(job));
  }
  assert.deepEqual(extras[0], s.pets.map(p => p.name));
  assert.equal(s.stages.length, 45);
  assert.equal(new Set(s.stages.map(t => t.monster)).size, 45);
  assert.deepEqual(monsters.map(([, i]) => i.stageStart), [0, 9, 18, 27, 36]);
  assert.deepEqual(monsters.map(([file]) => file), ['mobs.webp', 'pack1.webp', 'pack2.webp', 'pack3.webp', 'pack4.webp']);
  const regions = ordered('region');
  assert.equal(regions.length, 15);
  for (const [pack, { cells, rows, columns, stageStart }] of monsters) {
    assert.deepEqual([rows, columns], [3, 3], pack);
    for (const [index, name] of cells.flat().entries()) {
      const map = stageStart + index;
      const stage = s.stages[map];
      const region = Math.floor(map / 3);
      const image = regions[region][1];
      assert.equal(image.index, region);
      assert.equal(image.name, stage.name);
      assert.equal(stage.no, map % 3 + 1);
      assert.equal(stage.monster, name, pack + ' 第 ' + (index + 1) + ' 格');
    }
  }
});

test('15 位首领、3 间试炼和 4 个资源副本的编号与名称匹配实际游戏世界', t => {
  // 直接读取隔离的内存存档，避免依赖服务端配置使用数组还是对象字面量。
  initDb(':memory:');
  t.after(closeDb);
  const userId = createUser({ username: 'asset-check', passwordHash: 'unused', displayName: '星辉' });
  const { world, error } = idleRequest(userId, { type: 'create', job: '剑士' });
  assert.ok(world, error);
  for (const [type, rooms, count] of [
    ['boss', world.bosses, 15],
    ['dungeon', world.dungeon.rooms, 3],
    ['resource', world.resources, 4],
  ]) {
    const art = ordered(type);
    assert.equal(art.length, count);
    assert.equal(rooms.length, count);
    for (const [n, room] of rooms.entries()) {
      const [file, { index, name }] = art[n];
      assert.equal(index, n, file);
      if (type !== 'dungeon') assert.equal(index, room.id, file);
      if (type === 'boss') assert.equal(room.map, index * 3 + 2, file);
      assert.equal(name, room.name, file);
    }
  }
});

test('横屏装备图集覆盖 13 个真实装备索引和职业持武器立绘的有翼、无翼两版', () => {
  const { resources } = images['items.webp'];
  const equipmentSlots = [...images['items.webp'].equipmentSlots,'裤子'];
  const seen = new Set();
  for (const job of images['party.webp'].jobs) {
    const s = fresh(job, 0);
    const candidates = [...s.bag];
    // 固定抽取 8 个部位和两种铠甲，不依赖样本碰巧抽到所有图标。
    for (let n = 0; n < 8; n++) {
      for (const pick of [0, 0.5, 0.9]) {
        const values = [0.5, (n + 0.5) / 11, pick];
        candidates.push(drop(s, 'idle', () => values.shift() ?? 0));
      }
    }
    for (const item of candidates) {
      seen.add(item.icon);
      assert.equal(equipmentSlots[item.icon], item.slot, item.name);
      if (item.slot !== '武器') continue;
      const art = Object.values(images).filter(i => i.type === 'portrait' &&
        i.weapon === item.icon && i.job === item.job);
      assert.deepEqual(art.map(i => i.wings).sort(), [false, true], item.name);
    }
  }
  assert.deepEqual(seen, new Set(equipmentSlots.keys()));
  assert.deepEqual(resources, { gold: 13, dia: 14, stone: 15, boundDia: 14 });
});

test('卸下武器后每个职业都有专用空手立绘，可独立切换翅膀', () => {
  const portraits = Object.entries(images).filter(([, i]) => i.type === 'portrait');
  assert.equal(portraits.length, 14);
  for (const [job, key] of Object.entries({ 剑士: 'knight', 弓箭手: 'archer', 魔法师: 'mage' })) {
    const s = fresh(job, 0);
    const current = slot => s.bag.find(i => i.owner === s.main && i.slot === slot);
    act(s, { type: 'equip', id:s.bag[0].id });
    act(s, { type: 'unequip', id: current('武器').id });
    for (const wings of [false, true]) {
      if (wings) act(s, { type: 'equip', id: s.bag.find(i => i.slot === '翅膀').id });
      const weapon = current('武器')?.icon ?? null;
      assert.equal(weapon, null);
      assert.equal(Boolean(current('翅膀')), wings);
      const files = portraits.filter(([, i]) => i.job === job && i.weapon === weapon && i.wings === wings);
      assert.deepEqual(files.map(([file]) => file), [(wings ? 'empty' : 'emptybare') + key + '.webp']);
    }
  }
});

test('横屏 WAV 文件均为完整双声道 PCM，逐声道验证时长与非静音波形', () => {
  for (const [file, { durationMs }] of Object.entries(sounds)) {
    const { 'fmt ': format, data } = riff(file, 'WAVE');
    const { channels, bits, sampleRate } = pcm;
    const block = channels * bits / 8;
    assert.equal(format.readUInt16LE(0), 1, file);
    assert.equal(format.readUInt16LE(2), channels, file);
    assert.equal(format.readUInt32LE(4), sampleRate, file);
    assert.equal(format.readUInt32LE(8), sampleRate * block, file);
    assert.equal(format.readUInt16LE(12), block, file);
    assert.equal(format.readUInt16LE(14), bits, file);
    assert.equal(bits, 16);
    assert.equal(data.length, durationMs * sampleRate * block / 1000, file);
    for (let ch = 0; ch < channels; ch++) {
      let min = 0, max = 0, squares = 0;
      for (let k = ch * 2; k < data.length; k += block) {
        const v = data.readInt16LE(k);
        min = Math.min(min, v);
        max = Math.max(max, v);
        squares += v * v;
      }
      const rms = Math.sqrt(squares / (data.length / block));
      assert.ok(min < -512 && max > 512 && rms > 32, file + ' 声道 ' + ch);
    }
  }
});

// FFmpeg 可选。未安装时依然运行上面的文件、图集和格式校验。
test('解码图集逐像素对比 WebP 和 PNG 透明度，每格都有可见主体和透明留白', t => {
  if (spawnSync('ffmpeg', ['-version'], { windowsHide: true }).error?.code === 'ENOENT') {
    return t.skip('未安装 FFmpeg，跳过逐像素对比');
  }
  function alpha(file) {
    const result = spawnSync('ffmpeg', ['-v', 'error', '-i', fileURLToPath(file), '-vf', 'alphaextract',
      '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], { maxBuffer: 8 * 1024 * 1024, windowsHide: true });
    assert.equal(result.status, 0, String(result.stderr));
    return result.stdout;
  }
  for (const [file, { source, rows, columns, width, height, visibleX }] of sheets) {
    const pixels = alpha(new URL(file, media));
    assert.equal(pixels.length, width * height, file);
    assert.ok(pixels.equals(alpha(new URL(source, root))), file);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        let solid = 0, empty = 0;
        const [left, right] = visibleX?.[c] ?? [Math.round(c * width / columns), Math.round((c + 1) * width / columns)];
        for (let y = Math.round(r * height / rows); y < Math.round((r + 1) * height / rows); y++) {
          for (let x = left; x < right; x++) {
            const a = pixels[y * width + x];
            if (a > 150) solid++;
            if (a < 32) empty++;
            if (visibleX && (x === left || x === right - 1)) {
              assert.ok(a <= 150, file + ' 动作帧裁到角色主体，检查横坐标 ' + x);
            }
          }
        }
        const area = (right - left) * height / rows;
        assert.ok(solid > area * 0.05 && empty > area * 0.1, file + ' 第 ' + (r * columns + c) + ' 格');
      }
    }
  }
});

test('横屏前端引用全部发布文件，菜单、角色、首领与地图顺序匹配', () => {
  const main = source('main.js');
  const social = source('social.js');
  const audio = source('sound.js');
  const css = readdirSync(client).filter(f => f.endsWith('.css')).map(source).join('\n');
  const urls = new Set([...css.matchAll(/url\(\s*["']?([^"')]+\.webp)/g)].map(m => m[1]));
  assert.deepEqual(urls, new Set([...Object.keys(images).map(file => base + file),'/assets/wardrobe/supplies.webp','/assets/wardrobe/ranger.webp','/assets/wardrobe/rangerBattle.webp']));
  const words = list => [...list.matchAll(/['"]([^'"]+)['"]/g)].map(m => m[1]);
  const indexed = type => ordered(type).map(([file]) => file.replace('.webp', ''));
  assert.deepEqual(words(main.match(/\bjobs\s*=\s*\[([^\]]+)\]/)[1]), images['party.webp'].jobs);
  assert.deepEqual(words(main.match(/\bmapArt\s*=.*?\[([^\]]+)\]/)[1]), indexed('region'));
  assert.deepEqual(words(main.match(/\brooms\s*=\s*\[([^\]]+)\]/)[1]), indexed('dungeon'));
  assert.deepEqual(words(main.match(/\bresourceArt\s*=\s*\[([^\]]+)\]/)[1]), indexed('resource'));
  assert.deepEqual(words(social.match(/\bbossArt\s*=\s*\[([^\]]+)\]/)[1]), indexed('boss'));
  const packs = new Map([...css.matchAll(/\.monsters(?:\.pack(\d+))?\s*\{[^}]*?url\(\s*["']?([^"')]+\.webp)/g)]
    .map(([, index, url]) => [Number(index ?? 0), url]));
  assert.equal(packs.size, monsters.length);
  for (const [file, { stageStart }] of monsters) assert.equal(packs.get(stageStart / 9), base + file);
  assert.match(main, /\bextra\(index\s*%\s*9,.*?pack.*?Math\.floor\(index\s*\/\s*9\)/);
  const nav = images['nav.webp'].cells.flat();
  const buttons = [...main.matchAll(/\[['"]\w+['"],\s*['"]([^'"]+)['"],\s*(\d+)\]/g)];
  assert.equal(buttons.length, nav.length - 1);
  for (const [, label, n] of buttons) assert.equal(nav[n], label);
  assert.match(main, /icon\(7,\s*\d+,\s*true\)/);
  const tracks = words(audio.match(/Object\.fromEntries\(\s*\[([^\]]+)\]/)[1]);
  assert.deepEqual(tracks.map(k => k + '.wav').sort(), Object.keys(sounds).sort());
  assert.ok(audio.includes(base) && audio.includes('.wav'));
  const cues = [...main.matchAll(/\bsound\(([^;\n]+)/g)].flatMap(m => words(m[1]));
  for (const track of tracks) assert.ok(cues.includes(track), track);
});

test('分层换装七张图集保留透明通道，发布尺寸与取样矩形一致',()=>{
  const files=['abyss','arms','body','ranger','rangerBattle','royal','supplies'];
  assert.deepEqual(readdirSync(new URL('../assets/wardrobe/',media)).sort(),files.map(n=>n+'.webp'));
  for(const name of files){
    const {VP8X,ALPH}=riff('../assets/wardrobe/'+name+'.webp','WEBP');
    assert.ok(ALPH?.length>1);
    assert.deepEqual([VP8X.readUIntLE(4,3)+1,VP8X.readUIntLE(7,3)+1],name==='supplies'?[576,384]:[1536,1024]);
  }
});

