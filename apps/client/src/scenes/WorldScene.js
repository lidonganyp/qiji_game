import Phaser from 'phaser';
import EasyStar from 'easystarjs';
import manifest from '../assets/manifest.json';
import { session } from '../core/session.js';
import { EVT, CORRECT_REASON, DEFAULT_MAP_ID } from '@qiji/shared/protocol';
import { REALTIME } from '@qiji/shared/config/constants.js';


/**
 * 世界场景（切片唯一游戏场景）：
 * - Tiled 地图渲染（ground/overlay）、碰撞层、相机跟随
 * - WASD 移动 + 点击地面 A* 寻路（easystarjs）
 * - 远端玩家/怪物插值、伤害数字、掉落、自动攻击
 * 数值一律读服务端事件，本地只做移动预测与表现。
 */
export default class WorldScene extends Phaser.Scene {
  constructor() {
    super('World');
  }

  init() {
    this.ready = false;
    this.selfId = null;
    this.selfSprite = null;
    this.entities = new Map(); // id → { data, sprite, target }
    this.lootSprites = new Map();
    this.path = [];
    this.pathTarget = null;
    this.lastPathCalc = 0;
    this.targetId = null;
    this.lastInputSent = 0;
    this.lastAttackSent = 0;
    this.pendingPickup = null;
    this.clientDamage = [];
    this.keys = null;
    this.lastDir = 'down';
    this.localMoving = false;
    this.wasMoving = false;
    this.inputBlocked = false; // 断线→重连快照同步完成前暂停本机移动
  }

  create() {
    const net = this.registry.get('net');
    const hud = this.registry.get('hud');
    this.net = net;
    this.hud = hud;

    this.buildMap();
    this.bindInput();
    this.bindNet();

    hud.show();
    hud.setName(session.displayName || session.snapshot?.displayName || '无名侠客');
    if (session.snapshot) {
      hud.setInventory(session.snapshot.inventory || []);
      hud.updateStats({
        level: session.snapshot.level,
        exp: session.snapshot.exp,
        expNext: session.snapshot.expNext,
        hp: session.snapshot.hp,
        maxHp: session.snapshot.maxHp,
        qi: session.snapshot.qi,
        maxQi: session.snapshot.maxQi,
        gold: session.snapshot.gold,
        power: session.snapshot.power,
        stats: session.snapshot.stats,
      });
    }

    this.scene.launch('UIScene');
    this.joinRoom();
  }

  /* ============================== 地图 ============================== */

  buildMap() {
    const tilemap = manifest.tilemap;
    const map = this.make.tilemap({ key: tilemap.key });
    const tileset = map.addTilesetImage(
      manifest.tileset.key, manifest.tileset.key,
      manifest.tileset.tileW, manifest.tileset.tileH, 0, 0
    );
    this.map = map;
    this.groundLayer = map.createLayer(tilemap.layer.ground, tileset, 0, 0);
    this.groundLayer.setDepth(-1000);
    this.overlayLayer = map.createLayer(tilemap.layer.overlay, tileset, 0, 0);
    this.overlayLayer.setDepth(100000);

    const collision = map.getObjectLayer(tilemap.layer.collision);
    this.blocked = new Uint8Array(map.width * map.height);
    (collision?.objects || []).forEach(o => {
      const x0 = Math.floor(o.x / map.tileWidth);
      const y0 = Math.floor(o.y / map.tileHeight);
      const x1 = Math.max(x0, Math.ceil((o.x + (o.width || 0)) / map.tileWidth) - 1);
      const y1 = Math.max(y0, Math.ceil((o.y + (o.height || 0)) / map.tileHeight) - 1);
      for (let ty = y0; ty <= y1; ty++) {
        for (let tx = x0; tx <= x1; tx++) {
          if (tx >= 0 && ty >= 0 && tx < map.width && ty < map.height) {
            this.blocked[ty * map.width + tx] = 1;
          }
        }
      }
    });

    const grid = [];
    for (let y = 0; y < map.height; y++) {
      const row = [];
      for (let x = 0; x < map.width; x++) row.push(this.blocked[y * map.width + x]);
      grid.push(row);
    }
    // 测试/调试用：前 200 个碰撞格
    this.blockedTilesSample = [];
    for (let ty = 0; ty < map.height && this.blockedTilesSample.length < 200; ty++) {
      for (let tx = 0; tx < map.width && this.blockedTilesSample.length < 200; tx++) {
        if (this.blocked[ty * map.width + tx]) this.blockedTilesSample.push(`${tx},${ty}`);
      }
    }
    this.easystar = new EasyStar.js();
    this.easystar.setGrid(grid);
    this.easystar.setAcceptableTiles([0]);
    this.easystar.setIterationsPerCalculation(4000);

    this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.cameras.main.setBackgroundColor('#0d1a10');

    // 出生点（仅用于初始相机定位，真实位置由服务端决定）
    const spawnLayer = map.getObjectLayer(tilemap.layer.spawn);
    const spawn = (spawnLayer?.objects || []).find(o => o.name === 'player_spawn');
    this.spawnPoint = spawn ? { x: spawn.x, y: spawn.y } : { x: map.widthInPixels / 2, y: map.heightInPixels / 2 };
    this.cameras.main.centerOn(this.spawnPoint.x, this.spawnPoint.y);
  }

  isWalkable(x, y) {
    if (!this.map) return false;
    const tx = Math.floor(x / this.map.tileWidth);
    const ty = Math.floor(y / this.map.tileHeight);
    if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) return false;
    return this.blocked[ty * this.map.width + tx] === 0;
  }

  nearestWalkableTile(tx, ty, radius = 4) {
    const { width, height } = this.map;
    for (let r = 0; r <= radius; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const x = tx + dx;
          const y = ty + dy;
          if (x < 0 || y < 0 || x >= width || y >= height) continue;
          if (this.blocked[y * width + x] === 0) return { x, y };
        }
      }
    }
    return null;
  }

  /* ============================== 输入 ============================== */

  bindInput() {
    const kb = this.input.keyboard;
    this.keys = kb.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      up2: Phaser.Input.Keyboard.KeyCodes.UP,
      down2: Phaser.Input.Keyboard.KeyCodes.DOWN,
      left2: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right2: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
    });

    this.input.on('pointerdown', (pointer) => {
      if (!this.ready) return;
      const hits = this.input.hitTestPointer(pointer) || [];
      const monster = hits.find(o => o.getData && o.getData('kind') === 'monster');
      if (monster) {
        this.setTarget(monster.getData('id'));
        return;
      }
      const loot = hits.find(o => o.getData && o.getData('kind') === 'loot');
      if (loot) {
        this.pendingPickup = loot.getData('id');
        this.pickup(loot.getData('id'));
        return;
      }
      const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.targetId = null; // 点地面 = 取消锁定
      this.moveTo(world.x, world.y);
    });
  }

  moveTo(x, y) {
    const map = this.map;
    let tx = Math.floor(x / map.tileWidth);
    let ty = Math.floor(y / map.tileHeight);
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return;
    if (this.blocked[ty * map.width + tx]) {
      // 点到障碍：自动绕行到最近可行走格（验收 §8.2-2）
      const fallback = this.nearestWalkableTile(tx, ty, 4);
      if (!fallback) return;
      tx = fallback.x;
      ty = fallback.y;
    }
    const startTx = Math.floor(this.selfSprite.x / map.tileWidth);
    const startTy = Math.floor(this.selfSprite.y / map.tileHeight);
    this.pathTarget = { x: tx * map.tileWidth + map.tileWidth / 2, y: ty * map.tileHeight + map.tileHeight / 2 };
    this.lastPathCalc = this.time.now;
    this.easystar.findPath(startTx, startTy, tx, ty, (path) => {
      this.path = (path || []).map(p => ({
        x: p.x * map.tileWidth + map.tileWidth / 2,
        y: p.y * map.tileHeight + map.tileHeight / 2,
      }));
    });
    this.easystar.calculate();
  }

  setTarget(monsterId) {
    this.targetId = monsterId;
    const target = this.entities.get(monsterId);
    if (!target) return;
    this.path = [];
    if (target.sprite) this.hud.toast(`锁定 ${target.data.name || '怪物'}`);
  }

  /* ============================== 网络 ============================== */

  bindNet() {
    const net = this.net;
    net.on(EVT.WORLD_MOVE, (payload) => this.applyMoveBatch(payload));
    net.on(EVT.WORLD_CORRECT, (payload) => this.applyCorrection(payload));
    net.on(EVT.COMBAT_ACTION, (payload) => this.playRemoteAttack(payload));
    net.on(EVT.COMBAT_DAMAGE, (payload) => this.applyDamage(payload));
    net.on(EVT.COMBAT_DEATH, (payload) => this.applyDeath(payload));
    net.on(EVT.LOOT_SPAWN, (payload) => this.addGroundItem(payload));
    net.on(EVT.LOOT_DESPAWN, (payload) => this.removeGroundItem(payload.id));
    net.on(EVT.PLAYER_STATS, (payload) => {
      session.stats = payload;
      this.hud.updateStats(payload);
    });
    net.on(EVT.INVENTORY_UPDATE, (payload) => this.hud.setInventory(payload.inventory));
    net.on(EVT.SAVE_ACK, (payload) => {
      this.hud.setSaveStatus(`已存档 ${new Date(payload.at).toLocaleTimeString('zh-CN', { hour12: false })}`, '#6faf7f');
    });
    net.on(EVT.ONLINE_COUNT, (payload) => this.hud.setOnline(payload.n));
    net.on('__disconnect', () => {
      // 断线即冻结本机移动：清空路径/目标，避免断线期间继续本地寻路造成漂移
      this.pauseInput();
      this.hud.setSaveStatus('连接断开，自动重连中…', '#f08a4a');
    });
    net.on('__connect', () => {
      if (this.ready) {
        this.hud.setSaveStatus('已重连，正在同步…', '#8fb8f0');
        this.joinRoom(true);
      }
    });
  }

  /** 暂停输入并清空本地寻路状态（断线 / 同步中） */
  pauseInput() {
    this.inputBlocked = true;
    this.path = [];
    this.pathTarget = null;
    this.targetId = null;
    this.pendingPickup = null;
    this.localMoving = false;
    this.wasMoving = false;
    if (this.selfSprite) this.playState('idle');
  }

  async joinRoom(rejoin = false) {
    const ack = await this.net.request(EVT.ROOM_JOIN, { mapId: DEFAULT_MAP_ID });
    if (ack?.error || !ack?.self) {
      this.hud.toast(ack?.error || '进入地图失败');
      return;
    }
    const self = ack.self;
    this.selfId = self.id;
    session.snapshot = { ...(session.snapshot || {}), ...self };
    session.stats = {
      level: self.level, exp: self.exp, expNext: self.expNext, hp: self.hp, maxHp: self.maxHp,
      qi: self.qi, maxQi: self.maxQi, gold: self.gold, power: self.power, stats: self.stats,
    };
    this.hud.updateStats(session.stats);
    this.hud.setInventory(self.inventory || []);
    this.hud.setName(self.name);

    if (!this.selfSprite) {
      this.selfSprite = this.createSprite({ ...self, kind: 'player' });
      this.selfSprite.setDepth(self.y);
      this.cameras.main.startFollow(this.selfSprite, true, 0.12, 0.12);
      this.cameras.main.setDeadzone(80, 60);
    } else {
      this.selfSprite.x = self.x;
      this.selfSprite.y = self.y;
      this.selfSprite.anims.play(`${this.charKey(this.classIdOfSelf())}/down/idle`, true);
    }
    this.selfSprite.setData('id', self.id);
    this.selfSprite.setData('kind', 'player');
    this.entities.delete(self.id);

    ack.players.forEach(p => {
      if (p.id === self.id) return;
      this.upsertEntity(p);
    });
    ack.monsters.forEach(m => this.upsertEntity(m));
    ack.groundItems.forEach(g => this.addGroundItem(g));

    this.ready = true;
    // 以服务端快照为准：清空本地路径并恢复输入（重连握手完成）
    this.path = [];
    this.pathTarget = null;
    this.wasMoving = false;
    this.inputBlocked = false;
    this.hud.setSaveStatus(rejoin ? '已回到地图' : '已连接', '#6faf7f');
  }

  classIdOfSelf() {
    return session.snapshot?.classId || session.classId || 'sword';
  }

  charKey(classId) {
    const entry = manifest.characters.find(c => c.classId === classId);
    return entry ? entry.key : manifest.characters[0].key;
  }

  monsterDef(name) {
    return manifest.monsters.find(m => m.monsterType === name)
      || manifest.bosses.find(m => m.monsterType === name)
      || manifest.monsters[0];
  }

  createSprite(data) {
    let def;
    let key;
    if (data.kind === 'player') {
      key = this.charKey(data.classId || 'sword');
      def = manifest.characters.find(c => c.key === key);
    } else {
      def = this.monsterDef(data.name);
      key = def.key;
    }
    const sprite = this.add.sprite(data.x, data.y, key, `${key}/down/idle_0`);
    sprite.setOrigin(def.anchor.x / def.frameW, def.anchor.y / def.frameH);
    sprite.setDepth(data.y);
    sprite.setData('id', data.id);
    sprite.setData('kind', data.kind);
    sprite.setInteractive({ useHandCursor: true });
    sprite.play(`${key}/down/idle`);
    return sprite;
  }

  upsertEntity(data) {
    if (!data || data.id === this.selfId) return;
    let entry = this.entities.get(data.id);
    if (!entry) {
      entry = { data, sprite: this.createSprite(data), target: { x: data.x, y: data.y }, animKey: '' };
      entry.sprite.x = data.x;
      entry.sprite.y = data.y;
      this.entities.set(data.id, entry);
    }
    entry.data = { ...entry.data, ...data };
    entry.target = { x: data.x, y: data.y };
    return entry;
  }

  applyMoveBatch(payload) {
    if (!this.ready || !payload?.entities) return;
    payload.entities.forEach(e => {
      if (e.id === this.selfId) {
        const sprite = this.selfSprite;
        if (sprite && Math.hypot(sprite.x - e.x, sprite.y - e.y) > 160) {
          sprite.x = e.x;
          sprite.y = e.y;
        }
        return;
      }
      this.upsertEntity(e);
    });
  }

  applyCorrection(payload) {
    if (!this.selfSprite) return;
    this.selfSprite.x = payload.x;
    this.selfSprite.y = payload.y;
    this.path = [];
    if (payload.reason === CORRECT_REASON.SPEED) this.hud.toast('移动过快，已校正位置');
    else if (payload.reason === CORRECT_REASON.BLOCKED) this.hud.toast('前方受阻');
  }

  applyDamage(payload) {
    const entry = this.entities.get(payload.targetId);
    const isSelf = payload.targetId === this.selfId;
    const isSelfSource = payload.sourceId === this.selfId;
    const sprite = isSelf ? this.selfSprite : entry?.sprite;
    if (sprite) {
      sprite.setTintFill(0xffffff);
      this.time.delayedCall(70, () => sprite.clearTint());
    }
    // 伤害数字只显示自己造成的 / 自己受到的（验收 §8.2-7）
    if (isSelf || isSelfSource) {
      const amount = payload.amount;
      this.clientDamage.push({ amount, crit: payload.crit, targetId: payload.targetId, sourceId: payload.sourceId, at: Date.now() });
      if (this.clientDamage.length > 200) this.clientDamage.shift();
      const x = sprite ? sprite.x : this.selfSprite.x;
      const y = sprite ? sprite.y - 48 : this.selfSprite.y - 48;
      this.showDamage(x, y, amount, payload.crit);
    }
    if (isSelf) this.applySelfHp(payload.hpAfter, payload.maxHp);
    else if (entry) {
      entry.data.hp = payload.hpAfter;
      entry.data.maxHp = payload.maxHp;
    }
  }

  applySelfHp(hp, maxHp) {
    if (!session.stats) return;
    session.stats.hp = hp;
    session.stats.maxHp = maxHp;
    this.hud.updateStats(session.stats);
  }

  applyDeath(payload) {
    if (payload.kind === 'monster') {
      const entry = this.entities.get(payload.targetId);
      if (entry?.sprite) {
        entry.sprite.anims.stop();
        entry.sprite.setAlpha(0.35);
        this.tweens.add({
          targets: entry.sprite,
          alpha: 0,
          duration: 420,
          onComplete: () => {
            entry.sprite.destroy();
            this.entities.delete(payload.targetId);
          },
        });
      }
      if (this.targetId === payload.targetId) this.targetId = null;
      this.hud.toast(`击杀！经验 +${payload.exp}，金币 +${payload.gold}`);
    } else if (payload.kind === 'player' && payload.targetId === this.selfId) {
      this.targetId = null;
      this.path = [];
      this.hud.toast('你已倒下，将在出生点复活');
    }
  }

  addGroundItem(payload) {
    if (this.lootSprites.has(payload.id)) return;
    const slot = payload.item?.slot;
    const icon = manifest.ui.icons;
    const frame = icon.names.includes(slot) ? slot : icon.names[0];
    const sprite = this.add.sprite(payload.x, payload.y, icon.key, frame);
    sprite.setOrigin(0.5, 0.85);
    sprite.setScale(0.75);
    sprite.setDepth(payload.y);
    sprite.setData('id', payload.id);
    sprite.setData('kind', 'loot');
    sprite.setInteractive({ useHandCursor: true });
    this.tweens.add({ targets: sprite, y: payload.y - 3, duration: 700, yoyo: true, repeat: -1 });
    this.lootSprites.set(payload.id, sprite);
    this.registry.set('lootMeta:' + payload.id, payload);
  }

  removeGroundItem(id) {
    const sprite = this.lootSprites.get(id);
    if (sprite) {
      this.tweens.killTweensOf(sprite);
      sprite.destroy();
      this.lootSprites.delete(id);
    }
  }

  async pickup(id) {
    const meta = this.registry.get('lootMeta:' + id);
    const ack = await this.net.request(EVT.LOOT_PICKUP, { id });
    if (ack?.ok) {
      this.hud.toast(`拾取 ${ack.item?.name || '物品'}`);
      this.pendingPickup = null;
      this.hud.setInventory(ack.inventory);
      this.removeGroundItem(id);
    } else if (ack?.reason === 'too_far' && meta) {
      this.moveTo(meta.x, meta.y);
      this.hud.toast('走近后自动拾取');
      this.time.delayedCall(900, () => {
        if (this.pendingPickup === id) this.pickup(id);
      });
    } else if (ack?.reason === 'protected') {
      this.hud.toast('该掉落属于首击玩家，30 秒后可拾取');
      this.pendingPickup = null;
    } else {
      this.pendingPickup = null;
    }
  }

  showDamage(x, y, amount, crit) {
    const ui = this.scene.get('UIScene');
    if (ui?.showDamage) ui.showDamage(x, y, amount, crit);
  }

  dirTo(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
    return dy > 0 ? 'down' : 'up';
  }

  attackAnimDuration(data) {
    const def = data.kind === 'player'
      ? manifest.characters.find(c => c.key === this.charKey(data.classId || 'sword'))
      : this.monsterDef(data.name);
    const spec = def?.anims?.attack;
    return spec ? Math.round((spec.frames / spec.fps) * 1000) : 400;
  }

  /** 远端玩家攻击动作：只播表现，不参与伤害计算（伤害仍以 combat:damage 为准） */
  playRemoteAttack({ sourceId, targetId, dir }) {
    if (!sourceId || sourceId === this.selfId) return;
    const entry = this.entities.get(sourceId);
    if (!entry?.sprite) return;
    const target = this.entities.get(targetId);
    const face = dir || (target?.sprite ? this.dirTo(entry.sprite, target.sprite) : entry.data.dir) || 'down';
    entry.data.dir = face;
    entry.data.moving = false;
    entry.attackUntil = this.time.now + this.attackAnimDuration(entry.data);
    const animKey = `${this.spriteKeyOf(entry.data)}/${face}/attack`;
    if (this.anims.exists(animKey)) {
      entry.animKey = animKey;
      entry.sprite.play(animKey, true);
    }
  }

  /* ============================== 主循环 ============================== */

  update(time, delta) {
    if (!this.ready || !this.selfSprite) return;
    const dt = Math.min(delta, 100) / 1000;
    const speed = REALTIME.PLAYER_SPEED;

    let dx = 0;
    let dy = 0;
    if (this.keys.left.isDown || this.keys.left2.isDown) dx -= 1;
    if (this.keys.right.isDown || this.keys.right2.isDown) dx += 1;
    if (this.keys.up.isDown || this.keys.up2.isDown) dy -= 1;
    if (this.keys.down.isDown || this.keys.down2.isDown) dy += 1;

    let moving = false;
    const blocked = this.inputBlocked;
    if (!blocked && (dx !== 0 || dy !== 0)) {
      this.path = [];
      this.pathTarget = null;
      const len = Math.hypot(dx, dy) || 1;
      const nx = this.selfSprite.x + (dx / len) * speed * dt;
      const ny = this.selfSprite.y + (dy / len) * speed * dt;
      // 分轴移动，撞墙时仍可沿另一轴滑动
      if (this.isWalkable(nx, this.selfSprite.y)) this.selfSprite.x = nx;
      if (this.isWalkable(this.selfSprite.x, ny)) this.selfSprite.y = ny;
      moving = true;
      this.setDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      this.playState('walk');
      this.localMoving = true;
    } else if (!blocked && this.path.length > 0) {
      const next = this.path[0];
      const ddx = next.x - this.selfSprite.x;
      const ddy = next.y - this.selfSprite.y;
      const dist = Math.hypot(ddx, ddy);
      if (dist < 4) {
        this.path.shift();
        if (this.path.length === 0) this.pathTarget = null;
      } else {
        const step = Math.min(dist, speed * dt);
        const nx = this.selfSprite.x + (ddx / dist) * step;
        const ny = this.selfSprite.y + (ddy / dist) * step;
        if (this.isWalkable(nx, ny)) {
          this.selfSprite.x = nx;
          this.selfSprite.y = ny;
        } else {
          this.path = [];
          this.pathTarget = null;
        }
        this.setDir(Math.abs(ddx) > Math.abs(ddy) ? (ddx > 0 ? 'right' : 'left') : (ddy > 0 ? 'down' : 'up'));
        this.playState('walk');
        moving = true;
        this.localMoving = true;
      }
      // 每 200ms 重算一次寻路（架构 §3.4）
      if (this.pathTarget && time - this.lastPathCalc > 200) {
        this.lastPathCalc = time;
        const dest = this.pathTarget;
        this.moveTo(dest.x, dest.y);
      }
      this.easystar.calculate();
    } else {
      this.localMoving = false;
      this.playState('idle');
    }

    this.selfSprite.setDepth(this.selfSprite.y + 1); // 同 y 时玩家画在怪物/他人之上

    // 位置上报 10Hz；停止移动时补发一帧，避免服务端保留旧位置
    if (!blocked && (moving || (this.wasMoving && !moving) || this.localMoving) && time - this.lastInputSent >= 100) {
      this.lastInputSent = time;
      this.net.emit(EVT.MOVE_INPUT, {
        x: Math.round(this.selfSprite.x),
        y: Math.round(this.selfSprite.y),
        dir: this.lastDir,
        moving,
      });
    }
    this.wasMoving = moving;

    // 自动攻击（800ms 一次，数值由服务端裁决）
    if (!blocked && this.targetId) {
      const target = this.entities.get(this.targetId);
      if (!target?.sprite) {
        this.targetId = null;
      } else {
        const dist = Math.hypot(target.sprite.x - this.selfSprite.x, target.sprite.y - this.selfSprite.y);
        if (dist > REALTIME.ATTACK_RANGE) {
          if (time - this.lastPathCalc > 250) {
            this.lastPathCalc = time;
            this.moveTo(target.sprite.x, target.sprite.y);
          }
          this.easystar.calculate();
        } else if (time - this.lastAttackSent >= REALTIME.ATTACK_COOLDOWN_MS) {
          this.lastAttackSent = time;
          this.playState('attack', true);
          this.net.emit(EVT.COMBAT_ATTACK, { targetId: this.targetId });
        }
      }
    } else if (!blocked && Phaser.Input.Keyboard.JustDown(this.keys.space)) {
      const nearest = this.nearestMonster(320);
      if (nearest) this.setTarget(nearest.data.id);
    }

    // 远端实体插值（100ms）
    const alpha = Math.min(1, delta / REALTIME.INTERPOLATION_MS);
    this.entities.forEach(entry => {
      if (!entry.sprite) return;
      entry.sprite.x += (entry.target.x - entry.sprite.x) * alpha;
      entry.sprite.y += (entry.target.y - entry.sprite.y) * alpha;
      entry.sprite.setDepth(entry.sprite.y);
      // 远端攻击动作播放期间不被 idle/walk 覆盖
      if (entry.attackUntil && time < entry.attackUntil) return;
      if (entry.attackUntil) entry.attackUntil = 0;
      const animKey = `${this.spriteKeyOf(entry.data)}/${entry.data.dir || 'down'}/${entry.data.moving ? 'walk' : 'idle'}`;
      if (entry.animKey !== animKey && this.anims.exists(animKey)) {
        entry.animKey = animKey;
        entry.sprite.play(animKey, true);
      }
    });
  }

  spriteKeyOf(data) {
    if (data.kind === 'player') return this.charKey(data.classId || 'sword');
    return this.monsterDef(data.name).key;
  }

  setDir(dir) {
    if (this.lastDir === dir) return;
    this.lastDir = dir;
    this.playState(this.localMoving ? 'walk' : 'idle');
  }

  playState(state, oneShot = false) {
    if (!this.selfSprite) return;
    const key = `${this.charKey(this.classIdOfSelf())}/${this.lastDir}/${state}`;
    if (!this.anims.exists(key)) return;
    if (oneShot) {
      this.selfSprite.play(key, true);
      this.selfSprite.once('animationcomplete', () => {
        if (this.selfSprite) this.selfSprite.play(`${this.charKey(this.classIdOfSelf())}/${this.lastDir}/idle`, true);
      });
    } else {
      this.selfSprite.play(key, true);
    }
  }

  nearestMonster(range) {
    let best = null;
    let bestDist = range;
    this.entities.forEach(entry => {
      if (entry.data.kind !== 'monster') return;
      if ((entry.data.hp ?? 1) <= 0) return; // 跳过已死亡待淡出的怪
      const d = Math.hypot(entry.sprite.x - this.selfSprite.x, entry.sprite.y - this.selfSprite.y);
      if (d < bestDist) {
        best = entry;
        bestDist = d;
      }
    });
    return best;
  }

  /** 测试钩子：自身快照 */
  selfSnapshot() {
    return {
      id: this.selfId,
      x: Math.round(this.selfSprite?.x ?? 0),
      y: Math.round(this.selfSprite?.y ?? 0),
      classId: this.classIdOfSelf(),
      stats: session.stats,
      inventory: this.hud?.inventory || [],
      equipment: this.hud?.equipment || [],
      targetId: this.targetId,
    };
  }

  /** 测试钩子：实体与伤害日志 */
  snapshot() {
    return {
      ready: this.ready === true,
      selfId: this.selfId || null,
      self: this.selfSnapshot(),
      entities: [...(this.entities?.values() || [])]
        .filter(e => e && e.sprite)
        .map(e => ({ ...e.data, x: Math.round(e.sprite.x), y: Math.round(e.sprite.y) })),
      loot: this.lootSprites?.size || 0,
      damage: this.clientDamage?.slice(-20) || [],
      pendingPickup: this.pendingPickup || null,
    };
  }
}
