/**
 * 战斗场景 - BOSS战与副本战斗（全屏电影级）
 * 独立于ForgeScene的内联战斗，提供沉浸式战斗体验
 */
import { Container, Graphics, Text } from 'pixi.js';
import { game } from '../main.js';
import { COLORS, FONT, SCREEN_W, SCREEN_H, COMBAT, ANIM, LOOT } from '../config/constants.js';
import { M_DATA, ELEMENTS, WORLD_BOSSES, DUNGEONS, CLASS_LIST, PETS, MATERIALS, E_POOL } from '../config/data.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { createTopBar, createProgressBar, createButton, createDamageNumber, createPanel, createToast } from '../display/UIComponents.js';

// ── 常量 ─────────────────────────────────────────────────
const CHAR_ICON_SIZE = 72;
const BOSS_ICON_SIZE = 96;
const BATTLE_TURN_DELAY = 600;
const VS_SIZE = 48;

const FONT_FAMILY = 'Microsoft YaHei, sans-serif';

// ══════════════════════════════════════════════════════════
// BattleScene
// ══════════════════════════════════════════════════════════

export class BattleScene {
  constructor(app) {
    this.app = app;
    this.container = new Container();

    // 参数
    this._type = 'boss';        // 'boss' | 'dungeon'
    this._bossId = null;
    this._dungeonId = null;

    // 战斗数据
    this._combatSystem = new CombatSystem();
    this._enemy = null;
    this._enemyHp = 0;
    this._enemyMaxHp = 0;
    this._playerHp = 0;
    this._playerMaxHp = 0;

    // UI 引用
    this._playerIcon = null;
    this._playerHpBar = null;
    this._playerBuffsContainer = null;
    this._enemyIcon = null;
    this._enemyHpBar = null;
    this._enemyNameText = null;
    this._enemyElementText = null;
    this._vsText = null;
    this._logContainer = null;
    this._logLines = [];
    this._dmgLayer = null;
    this._actionLayer = null;

    // 状态
    this._isBattling = false;
    this._ticker = null;
    this._timeouts = [];
    this._autoCloseTimer = null;
    this._bossPhase = 0;          // BOSS 阶段：0 未触发 / 1 阶段切换 / 2 狂暴
  }

  /* ===================== 生命周期 ===================== */

  async onEnter(params = {}) {
    this._type = params.type || 'boss';
    this._bossId = params.bossId || null;
    this._dungeonId = params.dungeonId || null;

    // 副本入口兜底：未指定副本时选当前等级可进入的最高级副本（避免打"未知敌人"）
    if (this._type === 'dungeon' && !this._dungeonId) {
      this._dungeonId = this._pickDefaultDungeon();
    }

    // 副本进入校验：等级 + 每日次数（dailyLimit 之前完全未被读取）
    if (this._type === 'dungeon') {
      const err = this._checkDungeonEntry();
      if (err) {
        this._buildBackground();
        const topBar = createTopBar('副本战斗', true);
        topBar.onBack(() => game.scene.back());
        this.container.addChild(topBar.container);
        this.container.addChild(createToast(err));
        const t = setTimeout(() => game.scene.back(), 1800);
        this._timeouts.push(t);
        return;
      }
    }

    this._buildBackground();
    this._buildTopBar();
    this._buildBattleField();
    this._buildVS();
    this._buildBattleLog();
    this._buildDmgLayer();
    this._initEnemy();
    this._initPlayerState();
    this._updateAllDisplay();
    this._startIdleAnimations();

    // 自动开始战斗
    const t = setTimeout(() => this._startBattleSequence(), 800);
    this._timeouts.push(t);
  }

  onExit() {
    this._cleanup();
  }

  /* ===================== 副本入口校验 ===================== */

  /** 未指定副本时，选当前等级可进入的最高级副本（都不可进入则返回首个副本） */
  _pickDefaultDungeon() {
    const level = game.state.get('level') || 1;
    const unlocked = DUNGEONS.filter(d => level >= (d.level || 1));
    const pick = unlocked.length ? unlocked[unlocked.length - 1] : DUNGEONS[0];
    return pick ? pick.id : null;
  }

  /** @returns {string|null} 不可进入时返回提示文案 */
  _checkDungeonEntry() {
    const dungeon = DUNGEONS.find(d => d.id === this._dungeonId);
    if (!dungeon) return '副本不存在';

    game.state.refreshDaily();

    const level = game.state.get('level') || 1;
    if (level < (dungeon.level || 1)) {
      return `需要达到 Lv.${dungeon.level} 才能挑战${dungeon.name}`;
    }
    if (game.state.getDungeonRunsLeft(dungeon.id, dungeon.dailyLimit) <= 0) {
      return `${dungeon.name}今日次数已用完（${dungeon.dailyLimit} 次/日）`;
    }
    return null;
  }

  /* ===================== 背景 ===================== */

  _buildBackground() {
    // 深色全屏背景
    const bg = new Graphics();
    bg.beginFill(0x050510);
    bg.drawRect(0, 0, SCREEN_W, SCREEN_H);
    bg.endFill();
    this.container.addChild(bg);

    // 战场氛围光效 - 上方暗红
    const glowTop = new Graphics();
    glowTop.beginFill(0x3a0a0a, 0.2);
    glowTop.drawEllipse(SCREEN_W / 2, 150, 500, 250);
    glowTop.endFill();
    this.container.addChild(glowTop);

    // 下方暗蓝
    const glowBot = new Graphics();
    glowBot.beginFill(0x0a0a3a, 0.15);
    glowBot.drawEllipse(SCREEN_W / 2, 900, 450, 200);
    glowBot.endFill();
    this.container.addChild(glowBot);

    // 中央对战线
    const centerLine = new Graphics();
    centerLine.lineStyle(1, COLORS.GOLD, 0.15);
    centerLine.moveTo(SCREEN_W / 2, 100);
    centerLine.lineTo(SCREEN_W / 2, 750);
    this.container.addChild(centerLine);
  }

  /* ===================== 顶栏 ===================== */

  _buildTopBar() {
    const topBar = createTopBar(this._getBattleTitle(), true);
    topBar.container.y = 0;
    topBar.onBack(() => {
      if (!this._isBattling) {
        game.scene.back();
      }
    });
    this.container.addChild(topBar.container);
  }

  _getBattleTitle() {
    if (this._type === 'boss' && this._bossId) {
      const boss = WORLD_BOSSES.find(b => b.id === this._bossId);
      return boss ? `BOSS: ${boss.name}` : 'BOSS 战';
    }
    if (this._type === 'dungeon' && this._dungeonId) {
      const dungeon = DUNGEONS.find(d => d.id === this._dungeonId);
      return dungeon ? dungeon.name : '副本战斗';
    }
    return '战斗';
  }

  /* ===================== 战场布局 ===================== */

  _buildBattleField() {
    const fieldY = 120;
    const fieldH = 500;

    // 玩家区域（左侧）
    this._buildPlayerSide(fieldY, fieldH);

    // 敌人区域（右侧）
    this._buildEnemySide(fieldY, fieldH);
  }

  _buildPlayerSide(fieldY, fieldH) {
    const sideW = SCREEN_W / 2 - 30;
    const cx = sideW / 2 + 10;

    // 玩家角色图标
    const classData = this._getPlayerClassData();
    this._playerIcon = new Text(classData.icon, {
      fontSize: CHAR_ICON_SIZE,
      fill: '#ffffff',
    });
    this._playerIcon.anchor.set(0.5);
    this._playerIcon.position.set(cx, fieldY + 100);
    this.container.addChild(this._playerIcon);

    // 职业名
    const classLabel = new Text(classData.name, {
      fontFamily: FONT_FAMILY,
      fontSize: 16,
      fill: '#ffc832',
      fontWeight: 'bold',
    });
    classLabel.anchor.set(0.5, 0);
    classLabel.position.set(cx, fieldY + 150);
    this.container.addChild(classLabel);

    // 玩家名称
    const nameLabel = new Text(game.state.get('displayName'), {
      fontFamily: FONT_FAMILY,
      fontSize: 14,
      fill: '#cccccc',
    });
    nameLabel.anchor.set(0.5, 0);
    nameLabel.position.set(cx, fieldY + 172);
    this.container.addChild(nameLabel);

    // HP 条
    const hpBarW = sideW - 40;
    this._playerHpBar = createProgressBar(hpBarW, 24, 100, 100, COLORS.GREEN);
    this._playerHpBar.container.position.set(cx - hpBarW / 2, fieldY + 200);
    this.container.addChild(this._playerHpBar.container);

    // HP 标签
    const hpLabel = new Text('HP', {
      fontFamily: FONT_FAMILY,
      fontSize: 12,
      fill: '#44ff88',
      fontWeight: 'bold',
    });
    hpLabel.position.set(cx - hpBarW / 2, fieldY + 188);
    this.container.addChild(hpLabel);

    // Buff 指示器
    this._playerBuffsContainer = new Container();
    this._playerBuffsContainer.position.set(cx - hpBarW / 2, fieldY + 230);
    this.container.addChild(this._playerBuffsContainer);
  }

  _buildEnemySide(fieldY, fieldH) {
    const sideW = SCREEN_W / 2 - 30;
    const cx = SCREEN_W / 2 + sideW / 2 - 10;

    // 敌人图标
    this._enemyIcon = new Text('?', {
      fontSize: BOSS_ICON_SIZE,
      fill: '#ffffff',
    });
    this._enemyIcon.anchor.set(0.5);
    this._enemyIcon.position.set(cx, fieldY + 90);
    this.container.addChild(this._enemyIcon);

    // 元素标签
    this._enemyElementText = new Text('', {
      fontFamily: FONT_FAMILY,
      fontSize: 14,
      fill: '#aaaaaa',
    });
    this._enemyElementText.anchor.set(0.5, 0);
    this._enemyElementText.position.set(cx, fieldY + 150);
    this.container.addChild(this._enemyElementText);

    // 敌人名称
    this._enemyNameText = new Text('', {
      fontFamily: FONT_FAMILY,
      fontSize: 18,
      fill: '#ff4444',
      fontWeight: 'bold',
    });
    this._enemyNameText.anchor.set(0.5, 0);
    this._enemyNameText.position.set(cx, fieldY + 172);
    this.container.addChild(this._enemyNameText);

    // HP 条
    const hpBarW = sideW - 40;
    this._enemyHpBar = createProgressBar(hpBarW, 24, 100, 100, COLORS.RED);
    this._enemyHpBar.container.position.set(cx - hpBarW / 2, fieldY + 200);
    this.container.addChild(this._enemyHpBar.container);

    // HP 标签
    const hpLabel = new Text('HP', {
      fontFamily: FONT_FAMILY,
      fontSize: 12,
      fill: '#ff6666',
      fontWeight: 'bold',
    });
    hpLabel.position.set(cx - hpBarW / 2, fieldY + 188);
    this.container.addChild(hpLabel);
  }

  /* ===================== VS 显示 ===================== */

  _buildVS() {
    this._vsText = new Text('VS', {
      fontFamily: FONT_FAMILY,
      fontSize: VS_SIZE,
      fill: '#ffc832',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 6,
    });
    this._vsText.anchor.set(0.5);
    this._vsText.position.set(SCREEN_W / 2, 300);
    this.container.addChild(this._vsText);

    // VS 脉冲动画
    const baseScale = 1;
    const pulseTicker = () => {
      if (this._vsText && !this._isBattling) {
        const t = performance.now() * 0.003;
        const s = baseScale + Math.sin(t) * 0.08;
        this._vsText.scale.set(s);
      }
    };
    this.app.ticker.add(pulseTicker);
    this._vsPulseTicker = pulseTicker;
  }

  /* ===================== 战斗日志 ===================== */

  _buildBattleLog() {
    const logY = 650;
    const logH = 300;
    const logW = SCREEN_W - 40;

    const panel = createPanel(20, logY, logW, logH, '战斗日志');
    this.container.addChild(panel.container);

    this._logContainer = panel.content;
    this._logLines = [];
  }

  _addLogLine(text, color = '#cccccc') {
    const line = new Text(text, {
      fontFamily: FONT_FAMILY,
      fontSize: 13,
      fill: color,
      wordWrap: true,
      wordWrapWidth: SCREEN_W - 100,
    });
    line.position.set(10, this._logLines.length * 22);
    this._logContainer.addChild(line);
    this._logLines.push(line);

    // 保持最新日志可见
    if (this._logLines.length > 12) {
      const old = this._logLines.shift();
      this._logContainer.removeChild(old);
      old.destroy();
      // 重新定位
      this._logLines.forEach((l, i) => { l.y = i * 22; });
    }
  }

  /* ===================== 伤害层 ===================== */

  _buildDmgLayer() {
    this._dmgLayer = new Container();
    this.container.addChild(this._dmgLayer);
  }

  /* ===================== 初始化敌人 ===================== */

  _initEnemy() {
    if (this._type === 'boss' && this._bossId) {
      const boss = WORLD_BOSSES.find(b => b.id === this._bossId);
      if (boss) {
        // BOSS 使用多战血量追踪
        const bossDamage = game.state.get('bossDamage') || {};
        const previousDmg = bossDamage[this._bossId] || 0;
        const remainingHp = Math.max(1, boss.hp - previousDmg);

        this._enemy = {
          id: boss.id,
          name: boss.name,
          emoji: boss.icon,
          hp: remainingHp,
          maxHp: boss.hp,
          power: boss.atk,
          element: boss.element,
          level: boss.level,
          def: boss.def,
          isBoss: true,
        };
        this._enemyHp = remainingHp;
        this._enemyMaxHp = boss.hp;
      }
    } else if (this._type === 'dungeon' && this._dungeonId) {
      const dungeon = DUNGEONS.find(d => d.id === this._dungeonId);
      if (dungeon) {
        // 副本怪物基于等级生成
        const playerLevel = game.state.get('level');
        const monsterLevel = Math.max(dungeon.level, playerLevel);
        const idx = Math.min(Math.floor(monsterLevel / 15), M_DATA.length - 1);
        const mData = M_DATA[idx];
        const scale = 1 + (monsterLevel - mData.level) * 0.05;

        this._enemy = {
          id: dungeon.id,
          name: mData.name,
          emoji: mData.icon || mData.emoji,
          hp: Math.floor(mData.baseHp * scale * 2),
          maxHp: Math.floor(mData.baseHp * scale * 2),
          power: Math.floor(mData.basePower * scale),
          element: mData.element,
          level: monsterLevel,
          def: 0,
          isBoss: false,
        };
        this._enemyHp = this._enemy.hp;
        this._enemyMaxHp = this._enemy.hp;
      }
    }

    // 兜底
    if (!this._enemy) {
      this._enemy = {
        id: 'fallback',
        name: '未知敌人',
        emoji: '❓',
        hp: 1000,
        maxHp: 1000,
        power: 50,
        element: 'dark',
        level: 10,
        def: 0,
        isBoss: false,
      };
      this._enemyHp = 1000;
      this._enemyMaxHp = 1000;
    }

    // 更新显示
    this._bossPhase = 0;
    this._enemyIcon.text = this._enemy.emoji;
    this._enemyNameText.text = `${this._enemy.name} Lv.${this._enemy.level}`;
    const elem = ELEMENTS[this._enemy.element];
    this._enemyElementText.text = elem ? `${elem.icon} ${elem.name}` : '';
    this._enemyHpBar.setValue(this._enemyHp, this._enemyMaxHp);
  }

  /* ===================== 初始化玩家状态 ===================== */

  _initPlayerState() {
    const s = game.state.snapshot();
    this._playerHp = s.hp;
    this._playerMaxHp = s.maxHp;
    this._playerHpBar.setValue(this._playerHp, this._playerMaxHp);
  }

  _getPlayerClassData() {
    const classId = game.state.get('classId') || 'sword';
    return CLASS_LIST.find(c => c.id === classId) || CLASS_LIST[0];
  }

  /* ===================== 更新显示 ===================== */

  _updateAllDisplay() {
    this._playerHpBar.setValue(this._playerHp, this._playerMaxHp);
    this._enemyHpBar.setValue(this._enemyHp, this._enemyMaxHp);
    this._updatePlayerBuffs();
  }

  _updatePlayerBuffs() {
    this._playerBuffsContainer.removeChildren();
    const s = game.state.snapshot();
    const buffs = [];

    if (s.dmgReduce > 0) buffs.push({ icon: '🛡️', label: `减伤${Math.floor(s.dmgReduce * 100)}%` });
    if (s.critBonus > 0) buffs.push({ icon: '🎯', label: `暴击+${Math.floor(s.critBonus * 100)}%` });
    if (s.lifeSteal > 0) buffs.push({ icon: '🩸', label: `吸血${Math.floor(s.lifeSteal * 100)}%` });
    if (s.thornsDmg > 0) buffs.push({ icon: '🌵', label: `反伤${Math.floor(s.thornsDmg * 100)}%` });

    buffs.forEach((b, i) => {
      const buffText = new Text(`${b.icon}${b.label}`, {
        fontFamily: FONT_FAMILY,
        fontSize: 12,
        fill: '#aaaaaa',
      });
      buffText.position.set(i * 110, 0);
      this._playerBuffsContainer.addChild(buffText);
    });
  }

  /* ===================== 待机动画 ===================== */

  _startIdleAnimations() {
    // 玩家待机
    const playerBaseY = this._playerIcon.y;
    // 敌人待机
    const enemyBaseY = this._enemyIcon.y;

    this._ticker = () => {
      const t = performance.now() * 0.002;

      if (this._playerIcon && !this._isBattling) {
        this._playerIcon.y = playerBaseY + Math.sin(t) * 4;
      }
      if (this._enemyIcon && !this._isBattling) {
        this._enemyIcon.y = enemyBaseY + Math.sin(t + Math.PI) * 5;
      }
    };
    this.app.ticker.add(this._ticker);
  }

  /* ===================== 战斗序列 ===================== */

  _startBattleSequence() {
    if (this._isBattling) return;

    const s = game.state.snapshot();
    if (s.qi < COMBAT.QI_COST) {
      this._addLogLine('灵气不足，无法战斗！', '#ff4444');
      this._showExitButton();
      return;
    }

    this._isBattling = true;
    game.state.consumeQi(COMBAT.QI_COST);

    const combatStats = game.state.getCombatStats();

    // 主攻击统一取 getCombatStats().atk（内部已是 max(物攻, 魔攻)）
    const primaryAtk = Math.max(1, combatStats.atk || 0);

    if (this._type === 'boss') {
      game.audio?.play('sfx_boss_intro');
    } else if (this._type === 'dungeon') {
      const dungeon = DUNGEONS.find(d => d.id === this._dungeonId);
      if (dungeon) {
        const left = game.state.getDungeonRunsLeft(dungeon.id, dungeon.dailyLimit);
        this._addLogLine(`今日剩余次数：${Number.isFinite(left) ? left : '不限'}`, '#aaaaaa');
      }
    }

    // 构建战斗参数
    const playerState = {
      hp: this._playerHp,
      maxHp: this._playerMaxHp,
      power: primaryAtk,
      element: combatStats.element || 'fire',
      critRate: combatStats.critRate,
      critDmgMult: combatStats.critDmgMult,
      atkMult: combatStats.atkMult,
      dmgReduceMult: combatStats.dmgReduceMult,
      lifeStealRate: combatStats.lifeStealRate,
      thornsRate: combatStats.thornsRate,
    };

    const monster = {
      hp: this._enemyHp,
      maxHp: this._enemyMaxHp,
      power: this._enemy.power,
      element: this._enemy.element,
    };

    // 使用 CombatSystem 计算结果
    const result = this._combatSystem.doBattle(playerState, monster);

    // 逐回放动画
    this._replayBattleAnimation(result);
  }

  _replayBattleAnimation(result) {
    const turns = result.turns;
    let turnIndex = 0;

    const playTurn = () => {
      if (turnIndex >= turns.length) {
        // 战斗结束
        this._finishBattle(result);
        return;
      }

      const turn = turns[turnIndex];
      turnIndex++;

      // 回合标题
      this._addLogLine(`── 第 ${turn.turn} 回合 ──`, '#ffc832');

      // 玩家攻击动画
      this._animatePlayerAttack(turn.playerDmg, turn.playerCrit, () => {
        this._enemyHp = Math.max(0, this._enemyHp - turn.playerDmg);
        this._enemyHpBar.setValue(this._enemyHp, this._enemyMaxHp);
        this._updateBossPhase();

        const critText = turn.playerCrit ? ' [暴击!]' : '';
        this._addLogLine(
          `你造成 ${turn.playerDmg} 伤害${critText}`,
          turn.playerCrit ? '#ffc832' : '#ffffff'
        );

        // 吸血
        if (turn.playerHeal > 0) {
          this._playerHp = Math.min(this._playerMaxHp, this._playerHp + turn.playerHeal);
          this._playerHpBar.setValue(this._playerHp, this._playerMaxHp);
          this._addLogLine(`吸血恢复 ${turn.playerHeal} HP`, '#44ff88');
        }

        // 检查敌人是否死亡
        if (this._enemyHp <= 0) {
          this._animateEnemyDeath(() => this._finishBattle(result));
          return;
        }

        // 敌人攻击动画
        this._animateEnemyAttack(turn.monsterDmg, () => {
          this._playerHp = Math.max(0, this._playerHp - turn.monsterDmg);
          this._playerHpBar.setValue(this._playerHp, this._playerMaxHp);

          this._addLogLine(
            `${this._enemy.name} 造成 ${turn.monsterDmg} 伤害`,
            '#ff6666'
          );

          // 荆棘反伤
          if (turn.thornsDmg > 0) {
            this._enemyHp = Math.max(0, this._enemyHp - turn.thornsDmg);
            this._enemyHpBar.setValue(this._enemyHp, this._enemyMaxHp);
            this._updateBossPhase();
            this._addLogLine(`荆棘反弹 ${turn.thornsDmg} 伤害`, '#44ffff');
          }

          // 检查玩家是否死亡
          if (this._playerHp <= 0) {
            this._addLogLine('你被击败了...', '#ff4444');
            this._finishBattle(result);
            return;
          }

          // 下一回合
          const t = setTimeout(playTurn, BATTLE_TURN_DELAY);
          this._timeouts.push(t);
        });
      });
    };

    // 开场日志
    this._addLogLine(`⚔️ 挑战 ${this._enemy.name}！`, '#ffc832');
    this._addLogLine(`敌人战力: ${this._enemy.power} | 元素: ${ELEMENTS[this._enemy.element]?.name || '无'}`, '#aaaaaa');

    const t = setTimeout(playTurn, 500);
    this._timeouts.push(t);
  }

  /** BOSS 阶段音效：血量首次跌破 66% 触发阶段切换、跌破 30% 触发狂暴 */
  _updateBossPhase() {
    if (this._type !== 'boss' || !this._enemyMaxHp) return;
    const ratio = this._enemyHp / this._enemyMaxHp;
    if (ratio <= 0.3 && this._bossPhase < 2) {
      this._bossPhase = 2;
      game.audio?.play('sfx_boss_enrage');
      this._addLogLine('🔥 BOSS 进入狂暴！', '#ff4444');
    } else if (ratio <= 0.66 && this._bossPhase < 1) {
      this._bossPhase = 1;
      game.audio?.play('sfx_boss_phase');
      this._addLogLine('⚡ BOSS 阶段切换！', '#ffaa44');
    }
  }

  /* ===================== 战斗结束处理 ===================== */

  _finishBattle(result) {
    this._isBattling = false;

    if (result.won) {
      this._onVictory(result);
    } else {
      this._onDefeat(result);
    }
  }

  _onVictory(result) {
    this._addLogLine('', '#ffffff');
    this._addLogLine('🎉 战斗胜利！', '#ffc832');

    // 计算奖励
    let goldReward = 0;
    let expReward = 0;

    if (this._type === 'boss' && this._bossId) {
      const boss = WORLD_BOSSES.find(b => b.id === this._bossId);
      if (boss) {
        // 击杀后 BOSS 血量重置；每个 BOSS 每日只能领取一次奖励
        const bossDamage = { ...(game.state.get('bossDamage') || {}) };
        bossDamage[this._bossId] = 0;
        game.state.set('bossDamage', bossDamage);

        if (game.state.claimBossReward(this._bossId)) {
          goldReward = boss.rewards.gold;
          expReward = boss.rewards.exp;
          this._bossRewardClaimed = true;
          this._addLogLine(`💰 金币 +${goldReward}`, '#ffc832');
          this._addLogLine(`📈 经验 +${expReward}`, '#44ff88');
          game.events.emit('boss:killed', this._bossId);
        } else {
          this._bossRewardClaimed = false;
          this._addLogLine('今日已领取过该 BOSS 奖励，可继续挑战但不重复发放', '#aaaaaa');
        }
      }
    } else if (this._type === 'dungeon' && this._dungeonId) {
      const dungeon = DUNGEONS.find(d => d.id === this._dungeonId);
      if (dungeon) {
        const rewards = dungeon.rewards || {};
        goldReward = rewards.gold || 0;
        expReward = rewards.exp || 0;

        this._addLogLine(`💰 金币 +${goldReward}`, '#ffc832');
        if (expReward > 0) this._addLogLine(`📈 经验 +${expReward}`, '#44ff88');

        // 材料类奖励统一走 addMaterial
        Object.keys(MATERIALS).forEach(key => {
          const amount = rewards[key] || 0;
          if (amount <= 0) return;
          game.state.addMaterial(key, amount);
          const mat = MATERIALS[key];
          this._addLogLine(`${mat.icon} ${mat.name} +${amount}`, '#4488ff');
        });

        if (rewards.jade > 0) {
          game.state.set('jade', (game.state.get('jade') || 0) + rewards.jade);
          this._addLogLine(`💎 仙玉 +${rewards.jade}`, '#aa44ff');
        }

        // 宠物掉落
        (dungeon.drops || []).forEach(drop => {
          if (!drop || drop.type !== 'pet') return;
          if (Math.random() >= (drop.chance || 0)) return;
          const pet = PETS.find(p => p.id === drop.id);
          if (!pet) return;
          if (game.state.acquirePet(pet.id)) {
            this._addLogLine(`🐾 获得宠物：${pet.icon} ${pet.name}`, '#ffc832');
          } else {
            this._addLogLine(`🐾 ${pet.name} 已拥有`, '#aaaaaa');
          }
        });

        // 通关才消耗次数（同时推进每日任务 dungeon 进度）
        game.state.consumeDungeonRun(dungeon.id);
        const left = game.state.getDungeonRunsLeft(dungeon.id, dungeon.dailyLimit);
        this._addLogLine(`今日剩余次数：${Number.isFinite(left) ? left : '不限'}`, '#aaaaaa');

        game.audio?.play('sfx_dungeon_clear');
      }
    }

    // 发放奖励
    if (goldReward > 0) game.state.addGold(goldReward);
    if (expReward > 0) game.state.addExp(expReward);
    game.state.addKill();
    // 记录在线产出，供离线收益估算（docs/02 §24.4）
    game.state.recordBattleIncome(goldReward, expReward);

    // 恢复HP
    game.state.recoverHp(COMBAT.WIN_HP_RECOVER);

    // 掉落判定
    this._rollBossLoot();

    // 掉落高品质装备时跳转到LootScene
    game.save.save();

    // 显示结果弹窗
    this._showResultPopup(true, { gold: goldReward, exp: expReward });
  }

  _onDefeat(result) {
    this._addLogLine('', '#ffffff');
    this._addLogLine('💀 战斗失败...', '#ff4444');

    // BOSS 战：记录已造成的伤害
    if (this._type === 'boss' && this._bossId) {
      const bossDamage = { ...(game.state.get('bossDamage') || {}) };
      const boss = WORLD_BOSSES.find(b => b.id === this._bossId);
      const damageDealt = boss ? boss.hp - this._enemyHp : 0;
      bossDamage[this._bossId] = Math.max(bossDamage[this._bossId] || 0, damageDealt);
      game.state.set('bossDamage', bossDamage);

      this._addLogLine(`已造成 ${damageDealt} 伤害，下次继续`, '#aaaaaa');
    }

    // 恢复部分HP（失败保底 50%，避免越输越打不过）
    game.state.applyLoseHp();
    game.save.save();

    this._showResultPopup(false, {});
  }

  /* ===================== 掉落 ===================== */

  _rollBossLoot() {
    // BOSS 今日奖励已领取过则不再掉落
    if (this._type === 'boss' && !this._bossRewardClaimed) return;
    let dropQuality = 'green';

    if (this._type === 'boss' && this._bossId) {
      const boss = WORLD_BOSSES.find(b => b.id === this._bossId);
      if (boss) dropQuality = boss.rewards.dropQuality || 'purple';
    } else if (this._type === 'dungeon' && this._dungeonId) {
      const dungeon = DUNGEONS.find(d => d.id === this._dungeonId);
      if (dungeon && dungeon.rewards.minQuality) {
        dropQuality = dungeon.rewards.minQuality;
      }
    }

    // 品质加成
    const qualityBonus = game.state.get('qualityBonus') || 0;
    const qualityOrder = ['white', 'green', 'blue', 'purple', 'orange'];
    let qualityIdx = qualityOrder.indexOf(dropQuality);

    // 有概率提升品质
    if (Math.random() < 0.15 + qualityBonus) {
      qualityIdx = Math.min(qualityIdx + 1, qualityOrder.length - 1);
    }
    const finalQuality = qualityOrder[qualityIdx];

    // 从装备池中选取
    const pool = E_POOL.filter(e => e.quality === finalQuality);
    if (pool.length === 0) return;

    const template = pool[Math.floor(Math.random() * pool.length)];
    const item = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      ...template,
      power: template.basePower,
      equipped: false,
      refineLevel: 0,
    };

    // 跳转到 LootScene 展示
    const from = this._type === 'boss' ? 'boss' : 'dungeon';
    const t = setTimeout(() => {
      game.scene.goto('loot', { item, from });
    }, 2500);
    this._timeouts.push(t);
  }

  /* ===================== 战斗动画 ===================== */

  _animatePlayerAttack(dmg, isCrit, onDone) {
    const icon = this._playerIcon;
    if (!icon) { if (onDone) onDone(); return; }

    const origX = icon.x;
    const targetX = origX + 80;
    const dur = 250;

    // 斩击特效
    const slash = new Graphics();
    const slashColor = isCrit ? COLORS.GOLD : COLORS.WHITE;
    slash.lineStyle(isCrit ? 6 : 3, slashColor, 0.9);
    // 交叉斩
    const sx = SCREEN_W * 0.65;
    const sy = 280;
    slash.moveTo(sx - 40, sy - 40);
    slash.lineTo(sx + 40, sy + 40);
    slash.moveTo(sx + 40, sy - 40);
    slash.lineTo(sx - 40, sy + 40);
    this._dmgLayer.addChild(slash);

    // 伤害数字
    const dmgNum = createDamageNumber(dmg, isCrit ? 'crit' : 'normal');
    this._dmgLayer.addChild(dmgNum);
    dmgNum.startAnimation(SCREEN_W * 0.65, 240, () => {});

    // 暴击效果
    if (isCrit) {
      this._shakeScreen(10, 350);
      this._flashScreen(COLORS.GOLD, 0.2, 200);
    }

    // 敌人受击闪白
    this._flashEnemy(0xffffff, 200);

    // 玩家前冲动画
    const start = performance.now();
    const animate = () => {
      const elapsed = performance.now() - start;
      const t = Math.min(elapsed / dur, 1);

      if (t < 0.35) {
        const p = t / 0.35;
        icon.x = origX + (targetX - origX) * p;
      } else {
        const p = (t - 0.35) / 0.65;
        icon.x = targetX + (origX - targetX) * p;
      }

      if (t < 1) {
        requestAnimationFrame(animate);
      } else {
        icon.x = origX;
        // 清除斩击
        if (slash.parent) {
          slash.parent.removeChild(slash);
          slash.destroy();
        }
        if (onDone) onDone();
      }
    };
    requestAnimationFrame(animate);
  }

  _animateEnemyAttack(dmg, onDone) {
    const icon = this._enemyIcon;
    if (!icon) { if (onDone) onDone(); return; }

    const origX = icon.x;
    const targetX = origX - 80;
    const dur = 250;

    // 冲击特效
    const impact = new Graphics();
    impact.beginFill(COLORS.RED, 0.5);
    impact.drawCircle(SCREEN_W * 0.35, 300, 30);
    impact.endFill();
    this._dmgLayer.addChild(impact);

    // 伤害数字
    const dmgNum = createDamageNumber(dmg, 'normal');
    this._dmgLayer.addChild(dmgNum);
    dmgNum.startAnimation(SCREEN_W * 0.35, 260, () => {});

    // 玩家受击闪红
    this._flashScreen(0xff0000, 0.12, 200);

    // 敌人前冲动画
    const start = performance.now();
    const animate = () => {
      const elapsed = performance.now() - start;
      const t = Math.min(elapsed / dur, 1);

      if (t < 0.35) {
        const p = t / 0.35;
        icon.x = origX + (targetX - origX) * p;
      } else {
        const p = (t - 0.35) / 0.65;
        icon.x = targetX + (origX - targetX) * p;
      }

      if (t < 1) {
        requestAnimationFrame(animate);
      } else {
        icon.x = origX;
        if (impact.parent) {
          impact.parent.removeChild(impact);
          impact.destroy();
        }
        if (onDone) onDone();
      }
    };
    requestAnimationFrame(animate);
  }

  _animateEnemyDeath(onDone) {
    const icon = this._enemyIcon;
    if (!icon) { if (onDone) onDone(); return; }

    // 爆裂粒子
    this._spawnBurstParticles(icon.x, icon.y, 20);

    // 死亡动画：膨胀 + 淡出
    const start = performance.now();
    const dur = 600;
    const origScale = icon.scale.x;

    const animate = () => {
      const elapsed = performance.now() - start;
      const t = Math.min(elapsed / dur, 1);
      const ease = 1 - Math.pow(1 - t, 2);

      icon.alpha = 1 - ease;
      const s = origScale * (1 + ease * 0.8);
      icon.scale.set(s);

      if (t < 1) {
        requestAnimationFrame(animate);
      } else {
        icon.alpha = 0;
        if (onDone) onDone();
      }
    };
    requestAnimationFrame(animate);
  }

  /* ===================== 视觉效果 ===================== */

  _flashEnemy(color, duration) {
    const icon = this._enemyIcon;
    if (!icon) return;
    icon.tint = color;
    const t = setTimeout(() => { icon.tint = 0xffffff; }, duration);
    this._timeouts.push(t);
  }

  _flashScreen(color, alpha, duration) {
    const flash = new Graphics();
    flash.beginFill(color, alpha);
    flash.drawRect(0, 0, SCREEN_W, SCREEN_H);
    flash.endFill();
    this.container.addChild(flash);

    const start = performance.now();
    const animate = () => {
      const t = Math.min((performance.now() - start) / duration, 1);
      flash.alpha = 1 - t;
      if (t < 1) {
        requestAnimationFrame(animate);
      } else {
        if (flash.parent) flash.parent.removeChild(flash);
        flash.destroy();
      }
    };
    requestAnimationFrame(animate);
  }

  _shakeScreen(intensity, duration) {
    const stage = this.container;
    const origX = stage.x;
    const origY = stage.y;
    const start = performance.now();

    const animate = () => {
      const elapsed = performance.now() - start;
      const t = Math.min(elapsed / duration, 1);
      const decay = 1 - t;
      const shakeX = (Math.random() - 0.5) * 2 * intensity * decay;
      const shakeY = (Math.random() - 0.5) * 2 * intensity * decay;
      stage.position.set(origX + shakeX, origY + shakeY);
      if (t < 1) {
        requestAnimationFrame(animate);
      } else {
        stage.position.set(origX, origY);
      }
    };
    requestAnimationFrame(animate);
  }

  _spawnBurstParticles(cx, cy, count = 14) {
    const colors = [COLORS.GOLD, 0xff6644, 0xffaa22, 0xffffff, COLORS.RED];

    for (let i = 0; i < count; i++) {
      const p = new Graphics();
      const c = colors[Math.floor(Math.random() * colors.length)];
      const size = 2 + Math.random() * 5;
      p.beginFill(c, 1);
      p.drawCircle(0, 0, size);
      p.endFill();
      p.x = cx;
      p.y = cy;

      const angle = (Math.PI * 2 / count) * i + (Math.random() - 0.5) * 0.5;
      const speed = 4 + Math.random() * 6;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const life = 500 + Math.random() * 400;

      this._dmgLayer.addChild(p);

      const birthTime = performance.now();
      const animateParticle = () => {
        const elapsed = performance.now() - birthTime;
        const t = Math.min(elapsed / life, 1);
        p.x = cx + vx * t * 60;
        p.y = cy + vy * t * 60 + t * t * 100;
        p.alpha = 1 - t;
        if (t < 1) {
          requestAnimationFrame(animateParticle);
        } else {
          if (p.parent) p.parent.removeChild(p);
          p.destroy();
        }
      };
      requestAnimationFrame(animateParticle);
    }
  }

  /* ===================== 结果弹窗 ===================== */

  _showResultPopup(won, rewards) {
    const overlay = new Container();

    // 遮罩
    const bg = new Graphics();
    bg.beginFill(0x000000, 0.75);
    bg.drawRect(0, 0, SCREEN_W, SCREEN_H);
    bg.endFill();
    bg.eventMode = 'static';
    overlay.addChild(bg);

    // 面板
    const panelW = SCREEN_W - 80;
    const panelH = 360;
    const px = 40;
    const py = (SCREEN_H - panelH) / 2;

    const panel = new Graphics();
    panel.beginFill(COLORS.BG_PANEL, 0.95);
    panel.lineStyle(2, won ? COLORS.GOLD : COLORS.RED, 0.8);
    panel.drawRoundedRect(px, py, panelW, panelH, 16);
    panel.endFill();
    overlay.addChild(panel);

    // 标题
    const title = new Text(won ? '🎉 战斗胜利！' : '💀 战斗失败', {
      fontFamily: FONT_FAMILY,
      fontSize: 28,
      fill: won ? '#ffc832' : '#ff4444',
      fontWeight: 'bold',
    });
    title.anchor.set(0.5, 0);
    title.position.set(SCREEN_W / 2, py + 24);
    overlay.addChild(title);

    // 奖励信息
    if (won) {
      let rewardY = py + 80;

      if (rewards.gold > 0) {
        const goldText = new Text(`💰 金币 +${rewards.gold}`, {
          fontFamily: FONT_FAMILY,
          fontSize: 20,
          fill: '#ffc832',
        });
        goldText.anchor.set(0.5, 0);
        goldText.position.set(SCREEN_W / 2, rewardY);
        overlay.addChild(goldText);
        rewardY += 36;
      }

      if (rewards.exp > 0) {
        const expText = new Text(`📈 经验 +${rewards.exp}`, {
          fontFamily: FONT_FAMILY,
          fontSize: 20,
          fill: '#44ff88',
        });
        expText.anchor.set(0.5, 0);
        expText.position.set(SCREEN_W / 2, rewardY);
        overlay.addChild(expText);
        rewardY += 36;
      }

      const killText = new Text(`⚔️ 击杀数 +1`, {
        fontFamily: FONT_FAMILY,
        fontSize: 16,
        fill: '#cccccc',
      });
      killText.anchor.set(0.5, 0);
      killText.position.set(SCREEN_W / 2, rewardY);
      overlay.addChild(killText);
    } else {
      const infoText = new Text('恢复部分生命值，可再次挑战', {
        fontFamily: FONT_FAMILY,
        fontSize: 16,
        fill: '#aaaaaa',
      });
      infoText.anchor.set(0.5, 0);
      infoText.position.set(SCREEN_W / 2, py + 100);
      overlay.addChild(infoText);
    }

    // 按钮
    const btnY = py + panelH - 80;

    const backBtn = createButton('返回', 180, 50, {
      bg: COLORS.BG_CARD,
      border: COLORS.GOLD,
      textColor: '#ffc832',
      fontSize: 18,
    });
    const backBtnX = won ? SCREEN_W / 2 - 90 : SCREEN_W / 2 - 190;
    backBtn.container.position.set(backBtnX, btnY);
    backBtn.onClick(() => {
      if (overlay.parent) {
        overlay.parent.removeChild(overlay);
        overlay.destroy({ children: true });
      }
      game.scene.back();
    });
    overlay.addChild(backBtn.container);

    // 如果失败，显示再战按钮
    if (!won) {
      const retryBtn = createButton('再战', 180, 50, {
        bg: 0x222200,
        border: COLORS.ORANGE,
        textColor: '#ff8844',
        fontSize: 18,
      });
      retryBtn.container.position.set(SCREEN_W / 2 + 10, btnY);
      retryBtn.onClick(() => {
        if (overlay.parent) {
          overlay.parent.removeChild(overlay);
          overlay.destroy({ children: true });
        }
        // 重置战斗
        this._initPlayerState();
        this._initEnemy();
        this._logLines.forEach(l => { this._logContainer.removeChild(l); l.destroy(); });
        this._logLines = [];
        const t = setTimeout(() => this._startBattleSequence(), 500);
        this._timeouts.push(t);
      });
      overlay.addChild(retryBtn.container);
    }

    // 弹入动画
    overlay.alpha = 0;
    this.container.addChild(overlay);

    const start = performance.now();
    const animate = () => {
      const t = Math.min((performance.now() - start) / 300, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      overlay.alpha = ease;
      if (t < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }

  _showExitButton() {
    const btn = createButton('返回', 200, 56, {
      bg: COLORS.BG_CARD,
      border: COLORS.GOLD,
      textColor: '#ffc832',
      fontSize: 18,
    });
    btn.container.position.set(SCREEN_W / 2 - 100, SCREEN_H / 2);
    btn.onClick(() => game.scene.back());
    this.container.addChild(btn.container);
  }

  /* ===================== 清理 ===================== */

  _cleanup() {
    if (this._ticker) {
      this.app.ticker.remove(this._ticker);
      this._ticker = null;
    }
    if (this._vsPulseTicker) {
      this.app.ticker.remove(this._vsPulseTicker);
      this._vsPulseTicker = null;
    }
    this._timeouts.forEach(clearTimeout);
    this._timeouts = [];
    this._isBattling = false;
    this._enemy = null;

    while (this.container.children.length > 0) {
      const child = this.container.children[this.container.children.length - 1];
      this.container.removeChild(child);
      child.destroy({ children: true });
    }
  }
}
