/** 服务端玩家实体：位置/朝向属于会话状态，HP/背包/等级属于 PlayerState（落库口径） */
export class PlayerEntity {
  constructor({ userId, socketId, state, x, y, name, classId }) {
    this.id = `p${userId}`;
    this.kind = 'player';
    this.userId = userId;
    this.socketId = socketId;
    this.state = state;
    this.name = name || state.get('displayName') || '无名侠客';
    this.classId = classId || state.get('classId') || 'sword';
    this.level = state.get('level') || 1;
    this.x = x;
    this.y = y;
    this.dir = 'down';
    this.moving = false;
    this.online = true;
    this.lastMoveAt = 0;
    this.lastInputAt = 0;
    this.lastAttackAt = 0;
    this.disconnectAt = 0;
    this.respawnAt = 0;
    this.dirty = false;
  }

  get hp() {
    return Math.round(this.state.get('hp'));
  }

  get maxHp() {
    return this.state.getStats().maxHp;
  }

  snapshot() {
    return {
      id: this.id,
      kind: this.kind,
      userId: this.userId,
      name: this.name,
      classId: this.classId,
      level: this.state.get('level'),
      x: Math.round(this.x),
      y: Math.round(this.y),
      dir: this.dir,
      moving: this.moving,
      hp: this.hp,
      maxHp: this.maxHp,
      dead: this.state.isDead,
    };
  }

  toWire() {
    const s = this.snapshot();
    return { id: s.id, kind: s.kind, x: s.x, y: s.y, dir: s.dir, moving: s.moving, hp: s.hp, maxHp: s.maxHp, name: s.name, classId: s.classId, level: s.level };
  }
}
