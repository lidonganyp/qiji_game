import fs from 'node:fs';

/**
 * 读取 Tiled JSON（与客户端同一份文件）：只取 collision + spawn 两层。
 * 返回的 isWalkable 以像素坐标为准（角色脚底点）。
 */
export function loadMap(mapPath) {
  const json = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
  const width = json.width;
  const height = json.height;
  const tileW = json.tilewidth;
  const tileH = json.tileheight;
  const layer = (name, type) => (json.layers || []).find(l => l.name === name && (!type || l.type === type));

  const blocked = new Set();
  const collision = layer('collision', 'objectgroup');
  (collision?.objects || []).forEach(o => {
    const x0 = Math.floor(o.x / tileW);
    const y0 = Math.floor(o.y / tileH);
    const x1 = Math.max(x0, Math.ceil((o.x + (o.width || 0)) / tileW) - 1);
    const y1 = Math.max(y0, Math.ceil((o.y + (o.height || 0)) / tileH) - 1);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) blocked.add(`${tx},${ty}`);
    }
  });

  const spawns = (layer('spawn', 'objectgroup')?.objects || [])
    .filter(o => o.point)
    .map(o => ({ name: o.name || 'spawn', x: o.x, y: o.y }));

  const playerSpawn = spawns.find(s => s.name === 'player_spawn')
    || spawns.find(s => s.name.startsWith('player'))
    || { x: (width * tileW) / 2, y: (height * tileH) / 2 };
  const monsterSpawns = spawns.filter(s => s.name.startsWith('monster'));

  const inBounds = (x, y) => x >= 0 && y >= 0 && x < width * tileW && y < height * tileH;
  const isWalkable = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !inBounds(x, y)) return false;
    const tx = Math.floor(x / tileW);
    const ty = Math.floor(y / tileH);
    return !blocked.has(`${tx},${ty}`);
  };

  return {
    json, width, height, tileW, tileH, blocked, spawns, playerSpawn, monsterSpawns,
    pixelWidth: width * tileW,
    pixelHeight: height * tileH,
    inBounds,
    isWalkable,
    blockedTiles: [...blocked],
  };
}
