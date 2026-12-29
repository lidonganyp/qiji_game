/**
 * 玄铁熔炉 - 主玩法场景
 * 权威口径：docs/01 §3.1.2（首版 1-30 层 / 每 10 层一阶段 / 阶段末 BOSS / 失败保留材料）
 *          docs/01 §3.1.3（构筑三选一、只影响当日、推荐标记、8 秒自动选择）
 *          docs/01 §3.1.3.1（装备词条流派 P0）
 *          docs/game-design-balance.md §4 伤害公式 / §7 难度曲线与奖励
 *          docs/10 D4（连击保底不实现）/ D12（失败不清进度）
 */
import { Container, Graphics, Text, Sprite } from 'pixi.js';
import { game } from '../main.js';
import {
  COLORS, FONT, SCREEN_W, SCREEN_H, QUALITY, LOOT, FORGE, CONSTRUCTION, COMBAT, INVENTORY,
} from '../config/constants.js';
import { M_DATA, E_POOL, ELEMENTS, STAGE_BOSSES, SKILLS, MATERIALS } from '../config/data.js';
import * as ASSETS from '../config/assets.js';
import {
  createTopBar, createBottomNav, createPanel, createProgressBar, createButton,
  createCard, createToast, createDamageNumber,
} from '../display/UIComponents.js';

const FONT_FAMILY = 'Microsoft YaHei, sans-serif';
const QUALITY_ORDER = ['white', 'green', 'blue', 'purple', 'orange'];
const AUTO_PICK_SECONDS = CONSTRUCTION.AUTO_PICK_SECONDS;

function label(text, size = 16, color = '#ffffff', bold = false) {
  return new Text(text, {
    fontFamily: FONT_FAMILY,
    fontSize: size,
    fill: color,
    fontWeight: bold ? 'bold' : 'normal',
  });
}

export class ForgeScene {
  constructor(app) {
    this.app = app;
    this.container = new Container();

    this._monster = null;
    this._monsterView = null;
    this._busy = false;
    this._disposed = false;
    this._autoRounds = 0;
    this._autoActive = false;
    this._pendingSkill = null;
    this._lastBattleAt = 0;
    this._idleTimer = null;
    this._logLines = [];
    this._roundStats = null;
    this._listeners = [];
    this._constructionTimer = null;
  }

  /* ===================== 生命周期 ===================== */

  async onEnter() {
    this._disposed = false;
    game.state.refreshDaily();
    this._buildBackground();
    this._buildTopBar();
    this._buildLayerIndicator();
    this._buildMonsterDisplay();
    this._buildPlayerStats();
    this._buildLogPanel();
    this._buildActionButtons();
    this._buildBottomNav();

    await this._initMonster();
    this._updateAllStats();

    const off = game.events.on('state:change', () => this._updateAllStats());
    this._listeners.push(off);

    game.audio?.playBgm('bgm_boss_battle_loop');
    game.audio?.play('sfx_forge_enter');
    this._startIdleAnimation();
  }

  onExit() {
    this._disposed = true;
    this._busy = false;
    this._autoActive = false;
    this._autoRounds = 0;
    if (this._idleTimer) clearInterval(this._idleTimer);
    this._idleTimer = null;
    if (this._constructionTimer) clearInterval(this._constructionTimer);
    this._constructionTimer = null;
    this._listeners.forEach(off => { if (typeof off === 'function') off(); });
    this._listeners = [];
    game.audio?.playBgm('bgm_town_darkstone_loop');
  }

  /* ===================== 基础 UI ===================== */

  _buildBackground() {
    const bg = new Graphics();
    bg.beginFill(0x120a0a);
    bg.drawRect(0, 0, SCREEN_W, SCREEN_H);
    bg.endFill();
    this.container.addChild(bg);

    const glow = new Graphics();
    glow.beginFill(0xff5500, 0.08);
    glow.drawCircle(SCREEN_W / 2, 380, 320);
    glow.endFill();
    this.container.addChild(glow);
    this._bgGlow = glow;
  }

  _buildTopBar() {
    const topBar = createTopBar('玄铁熔炉', true);
    topBar.onBack(() => {
      if (this._autoActive) {
        this._stopAutoBattle();
        return;
      }
      game.scene.back();
    });
    this.container.addChild(topBar.container);
  }

  _buildLayerIndicator() {
    const panel = new Graphics();
    panel.beginFill(COLORS.BG_PANEL, 0.9);
    panel.lineStyle(1, COLORS.GOLD_DIM, 0.6);
    panel.drawRoundedRect(20, 92, SCREEN_W - 40, 78, 10);
    panel.endFill();
    this.container.addChild(panel);

    this._layerText = label('', 20, '#ffc832', true);
    this._layerText.position.set(40, 100);
    this.container.addChild(this._layerText);

    this._stageText = label('', 14, '#ffb070');
    this._stageText.position.set(40, 132);
    this.container.addChild(this._stageText);

    this._dots = new Container();
    this._dots.position.set(330, 108);
    this.container.addChild(this._dots);

    // 层数选择：可回退到已解锁的任意层刷养成（避免卡层死循环）
    const mkArrow = (text, x, delta) => {
      const btn = new Container();
      btn.position.set(x, 104);
      btn.eventMode = 'static';
      btn.cursor = 'pointer';
      const bg = new Graphics();
      bg.beginFill(COLORS.BG_CARD, 0.95);
      bg.lineStyle(1, COLORS.GOLD_DIM, 0.8);
      bg.drawRoundedRect(0, 0, 36, 36, 8);
      bg.endFill();
      btn.addChild(bg);
      const t = label(text, 18, '#ffc832', true);
      t.anchor.set(0.5);
      t.position.set(18, 17);
      btn.addChild(t);
      btn.on('pointertap', () => this._changeLayer(delta));
      this.container.addChild(btn);
    };
    mkArrow('◀', 644, -1);
    mkArrow('▶', 686, 1);
  }

  async _changeLayer(delta) {
    if (this._busy || this._autoActive) return;
    const cur = game.state.get('forgeLayer');
    const max = game.state.get('maxUnlockedLayer');
    const target = Math.min(Math.max(1, cur + delta), max);
    if (target === cur) return;
    game.state.setForgeLayer(target);
    await this._initMonster();
    this._updateAllStats();
    this._log(`切换到第 ${target} 层`);
  }

  _buildMonsterDisplay() {
    const area = new Container();
    area.position.set(SCREEN_W / 2, 370);
    this.container.addChild(area);

    this._monsterHolder = new Container();
    area.addChild(this._monsterHolder);

    this._monsterName = label('', 22, '#ffffff', true);
    this._monsterName.anchor.set(0.5);
    this._monsterName.position.set(0, -150);
    area.addChild(this._monsterName);

    this._monsterElem = label('', 15, '#ffb070');
    this._monsterElem.anchor.set(0.5);
    this._monsterElem.position.set(0, -124);
    area.addChild(this._monsterElem);

    const bar = createProgressBar(520, 26, 1, 1, COLORS.RED);
    bar.container.position.set(-260, 150);
    area.addChild(bar.container);
    this._monsterBar = bar;
  }

  _buildPlayerStats() {
    const panel = createPanel(20, 560, SCREEN_W - 40, 150, '状态');
    this.container.addChild(panel.container);

    this._powerText = label('', 18, '#ffc832', true);
    this._powerText.position.set(20, 18);
    panel.content.addChild(this._powerText);

    const hpBar = createProgressBar(300, 22, 0, 1, COLORS.GREEN);
    hpBar.container.position.set(20, 50);
    panel.content.addChild(hpBar.container);
    this._hpBar = hpBar;

    const qiBar = createProgressBar(300, 22, 0, 1, COLORS.BLUE);
    qiBar.container.position.set(350, 50);
    panel.content.addChild(qiBar.container);
    this._qiBar = qiBar;

    this._buffText = label('', 14, '#9fe8ff');
    this._buffText.position.set(20, 82);
    panel.content.addChild(this._buffText);

    this._comboText = label('', 14, '#ffd27f');
    this._comboText.position.set(350, 82);
    panel.content.addChild(this._comboText);

    this._tagText = label('', 13, '#c8a2ff');
    this._tagText.position.set(20, 108);
    panel.content.addChild(this._tagText);
  }

  _buildLogPanel() {
    const panel = createPanel(20, 722, SCREEN_W - 40, 250, '战报');
    this.container.addChild(panel.container);
    this._logContainer = panel.content;
    this._logText = new Text('', {
      fontFamily: FONT_FAMILY,
      fontSize: 15,
      fill: '#d8d8e8',
      lineHeight: 22,
      wordWrap: true,
      wordWrapWidth: SCREEN_W - 80,
    });
    this._logText.position.set(0, 0);
    this._logContainer.addChild(this._logText);
  }

  _buildActionButtons() {
    const y = 992;
    const defs = [
      { id: 'fight', text: '挑战', color: COLORS.GOLD, w: 170, x: 20, fn: () => this._startBattle() },
      { id: 'auto', text: '自动', color: COLORS.BLUE, w: 150, x: 205, fn: () => this._showAutoBattleSelector() },
      { id: 'skill', text: '技能', color: COLORS.PURPLE, w: 150, x: 370, fn: () => this._showSkillPopup() },
      { id: 'stats', text: '属性', color: COLORS.GRAY, w: 195, x: 535, fn: () => this._showStatsPopup() },
    ];
    this._buttons = {};
    defs.forEach(d => {
      const btn = createButton(d.text, d.w, 64, { bg: d.color });
      btn.container.position.set(d.x, y);
      btn.onClick(d.fn);
      this.container.addChild(btn.container);
      this._buttons[d.id] = btn.container;
    });
  }

  _buildBottomNav() {
    const nav = createBottomNav('forge');
    nav.onTabChange(tab => {
      const map = { home: 'main', forge: 'forge', equip: 'equip', rank: 'social', daily: 'daily' };
      const target = map[tab];
      if (target && target !== 'forge') {
        this._stopAutoBattle();
        game.scene.goto(target);
      }
    });
    this.container.addChild(nav.container);
  }

  /* ===================== 怪物 ===================== */

  _layerInfo(layer) {
    const stage = Math.min(3, Math.floor((layer - 1) / FORGE.LAYERS_PER_STAGE) + 1);
    const isBoss = layer % FORGE.LAYERS_PER_STAGE === 0;
    const boss = isBoss ? STAGE_BOSSES[stage - 1] : null;
    const index = Math.min(
      M_DATA.length - 1,
      Math.floor((layer - 1) / FORGE.MONSTER_LAYERS_PER_TIER)
    );
    return { stage, isBoss, boss, index, data: M_DATA[index] };
  }

  async _initMonster() {
    const layer = game.state.get('forgeLayer');
    const info = this._layerInfo(layer);
    const m = info.data;
    // docs/game-design-balance.md §7 难度曲线：t = 1 + 层数/10
    const t = 1 + layer / 10;
    const hpFactor = Math.pow(t, 1.5);
    const atkFactor = Math.pow(t, 1.2);
    const hpBase = m.baseHp * FORGE.MONSTER_HP_TURN_BASE;

    const name = info.isBoss ? info.boss.name : m.name;
    const element = info.isBoss ? info.boss.element : m.element;

    this._monster = {
      name,
      emoji: info.isBoss ? info.boss.icon : m.emoji,
      desc: info.isBoss ? info.boss.desc : m.desc,
      element,
      map: m.map,
      level: m.level,
      index: info.index,
      isBoss: info.isBoss,
      stage: info.stage,
      layer,
      maxHp: Math.floor(hpBase * hpFactor * (info.isBoss ? FORGE.STAGE_BOSS_HP_MULT : 1)),
      atk: Math.floor(m.basePower * atkFactor * (info.isBoss ? FORGE.STAGE_BOSS_ATK_MULT : 1)),
      def: Math.floor(m.basePower * 0.3),
      hp: 0,
    };
    this._monster.hp = this._monster.maxHp;

    await this._initMonsterDisplay();
    this._updateLayerDots();
  }

  async _initMonsterDisplay() {
    const m = this._monster;
    if (!m) return;
    this._monsterHolder.removeChildren();
    if (this._monsterSprite) {
      this._monsterSprite.destroy();
      this._monsterSprite = null;
    }

    const bossUrl = m.isBoss ? ASSETS.BOSS_IMAGES?.[`stage_boss_${m.stage}`] : null;
    const monsterUrl = !m.isBoss
      ? (ASSETS.MONSTER_IMAGES_BY_INDEX?.[m.index] || ASSETS.MONSTER_IMAGE_BY_NAME?.[m.name])
      : null;
    const url = bossUrl || monsterUrl;

    let view = null;
    if (url) {
      try {
        const size = m.isBoss ? 300 : 230;
        view = await game.assets.createSprite(url, { width: size, height: size, anchor: { x: 0.5, y: 0.5 } });
      } catch (e) {
        view = null;
      }
    }
    if (!view) {
      view = label(m.emoji, m.isBoss ? 150 : 120);
      view.anchor.set(0.5);
    }
    this._monsterSprite = view;
    this._monsterHolder.addChild(view);

    this._monsterName.text = `${m.isBoss ? '【阶段BOSS】' : ''}${m.name}`;
    const elem = ELEMENTS[m.element];
    this._monsterElem.text = `${elem ? elem.icon + elem.name + '系' : ''} · Lv.${m.level}${m.isBoss ? ' · 阶段末镇守' : ''}`;
    this._monsterBar.setValue(m.hp, m.maxHp);
  }

  _updateLayerDots() {
    const layer = game.state.get('forgeLayer');
    const max = game.state.get('maxUnlockedLayer');
    const info = this._layerInfo(layer);
    this._layerText.text = `第 ${layer} / ${FORGE.MAX_LAYER} 层`;
    this._stageText.text = `第 ${info.stage} 阶段${info.isBoss ? ' · 阶段BOSS' : ''} · 最高已解锁 ${max}${max >= FORGE.MAX_LAYER ? '（已通关）' : ''}`;

    this._dots.removeChildren();
    const start = (info.stage - 1) * FORGE.LAYERS_PER_STAGE + 1;
    for (let i = 0; i < FORGE.LAYERS_PER_STAGE; i++) {
      const l = start + i;
      const dot = new Graphics();
      const isBossLayer = l % FORGE.LAYERS_PER_STAGE === 0;
      const color = l === layer ? COLORS.GOLD : (l <= max ? COLORS.GREEN : 0x333344);
      dot.beginFill(color);
      dot.drawCircle(i * 30 + 12, 12, isBossLayer ? 11 : 8);
      dot.endFill();
      this._dots.addChild(dot);
    }
  }

  _startIdleAnimation() {
    let t = 0;
    this._idleTimer = setInterval(() => {
      if (this._disposed || !this._monsterSprite) return;
      t += 0.12;
      this._monsterSprite.y = Math.sin(t) * 6;
      if (this._bgGlow) this._bgGlow.alpha = 0.6 + Math.sin(t * 0.7) * 0.2;
    }, 50);
  }

  /* ===================== 状态显示 ===================== */

  _updateAllStats() {
    if (this._disposed) return;
    const s = game.state.snapshot();
    const st = game.state.getStats();
    const cs = game.state.getCombatStats();

    if (this._powerText) {
      this._powerText.text = `战力 ${s.power} · 攻 ${cs.atk} · 防 ${st.def} · 暴击 ${(cs.critRate * 100).toFixed(0)}%`;
    }
    if (this._hpBar) this._hpBar.setValue(s.hp, st.maxHp);
    if (this._qiBar) this._qiBar.setValue(s.qi, st.maxQi);

    if (this._buffText) {
      const parts = [];
      if (s.atkBonus) parts.push(`攻+${Math.round(s.atkBonus * 100)}%`);
      if (s.critBonus) parts.push(`暴+${Math.round(s.critBonus * 100)}%`);
      if (s.dmgReduce) parts.push(`减伤${Math.round(s.dmgReduce * 100)}%`);
      if (s.lootBonus) parts.push(`掉落+${Math.round(s.lootBonus * 100)}%`);
      if (s.qualityBonus) parts.push(`品质+${Math.round(s.qualityBonus * 100)}%`);
      if (s.goldBonus) parts.push(`金币+${Math.round(s.goldBonus * 100)}%`);
      if (s.fireBonus) parts.push(`火伤+${Math.round(s.fireBonus * 100)}%`);
      if (s.refineSave) parts.push(`淬炼保护${Math.round(s.refineSave * 100)}%`);
      if (s.luckyNext) parts.push('幸运符待生效');
      if (s.reviveArmed) parts.push('复活令待生效');
      this._buffText.text = parts.length > 0 ? `今日构筑：${parts.join(' ')}` : '今日构筑：暂无（每 5 层三选一）';
    }

    if (this._comboText) {
      this._comboText.text = `连击 ${s.comboCount}/${cs.comboCap} · 金币 ${s.gold}`;
    }

    if (this._tagText) {
      const tags = game.state.getBuildTags().filter(t => t.active).map(t => t.name);
      const sets = st.activeSets.map(a => `${a.name}${a.required}件`).filter((v, i, arr) => arr.indexOf(v) === i);
      const text = [
        tags.length ? `流派：${tags.join('、')}` : '流派：未激活',
        sets.length ? `套装：${sets.join(' ')}` : '',
      ].filter(Boolean).join(' · ');
      this._tagText.text = text;
    }
  }

  _log(msg) {
    this._logLines.push(msg);
    if (this._logLines.length > 8) this._logLines.shift();
    if (this._logText) this._logText.text = this._logLines.join('\n');
  }

  _setButtonsEnabled(enabled) {
    Object.entries(this._buttons || {}).forEach(([id, btn]) => {
      if (id === 'stats') return;
      btn.alpha = enabled ? 1 : 0.5;
      btn.eventMode = enabled ? 'static' : 'none';
    });
  }

  /* ===================== 战斗 ===================== */

  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async _startBattle() {
    if (this._busy || this._disposed) return;
    const cost = game.state.getChopQiCost();
    if (game.state.get('qi') < cost) {
      this.container.addChild(createToast('灵气不足，稍后再来'));
      return;
    }
    this._busy = true;
    this._setButtonsEnabled(false);
    try {
      const result = await this._fight();
      await this._finishBattle(result, false);
    } finally {
      this._busy = false;
      if (!this._disposed) this._setButtonsEnabled(true);
    }
  }

  /** 单场战斗（回合制，docs/game-design-balance.md §4） */
  async _fight() {
    const m = this._monster;
    const cs = game.state.getCombatStats();
    const st = game.state.getStats();
    const playerElem = game.state.get('element');
    const elemMult = this._elementMultiplier(playerElem, m.element);
    const elemBonus = 1 + (((st.elemAtkByKey || {})[`${playerElem}Dmg`] || 0)
      + ((st.elemAtkByKey || {}).allDmg || 0)) / 100;
    const fireBonus = playerElem === 'fire' ? (cs.fireBonus || 0) : 0;

    game.state.consumeQi(game.state.getChopQiCost());
    game.state.beginBattle();
    // 保底按战斗次数累计（docs/02 §24.3），胜负都计数
    game.state.set('pityPurple', (game.state.get('pityPurple') || 0) + 1);
    game.state.set('pityOrange', (game.state.get('pityOrange') || 0) + 1);

    let hp = game.state.get('hp');
    let qi = game.state.get('qi');
    let shield = 0;
    let critBuff = 0;
    let critBuffTurns = 0;
    let slowTurns = 0;
    let turns = 0;
    let dealt = 0;
    let taken = 0;

    const variance = (range) => range[0] + Math.random() * (range[1] - range[0]);

    // 开场技能
    const skill = this._consumePendingSkill(qi);
    if (skill) {
      qi -= skill.qiCost;
      if (skill.healPct) {
        const heal = Math.floor(cs.maxHp * skill.healPct);
        hp = Math.min(cs.maxHp, hp + heal);
        this._log(`施放【${skill.name}】，回复 ${heal} 生命`);
      }
      if (skill.critBuff) {
        critBuff = skill.critBuff;
        critBuffTurns = 3;
        this._log(`施放【${skill.name}】，暴击率 +${Math.round(skill.critBuff * 100)}%`);
      }
      if (skill.shieldPct) {
        shield = Math.floor(cs.maxHp * skill.shieldPct);
        this._log(`施放【${skill.name}】，获得 ${shield} 护盾`);
      }
      game.audio?.play('sfx_skill_burst');
    }

    while (turns < COMBAT.MAX_TURNS) {
      turns++;
      // ---- 玩家出手 ----
      // 技能伤害只在第一击生效（技能描述为单次爆发伤害）
      const skillMult = turns === 1 && skill && skill.dmgMult ? skill.dmgMult : 1;
      let dmg = cs.atk * skillMult * cs.atkMult
        * elemMult * elemBonus * (1 + fireBonus) * variance(COMBAT.PLAYER_DMG_VAR);
      const isCrit = Math.random() < Math.min(1, cs.critRate + (critBuffTurns > 0 ? critBuff : 0));
      if (isCrit) dmg *= cs.critDmgMult;
      const doubled = Math.random() < (cs.doubleDmgChance || 0);
      if (doubled) dmg *= 2;
      dmg *= 1 - m.def / (m.def + COMBAT.DEF_K);
      dmg = Math.max(1, Math.floor(dmg));

      m.hp = Math.max(0, m.hp - dmg);
      dealt += dmg;
      this._monsterBar.setValue(m.hp, m.maxHp);
      this._showDmg(dmg, isCrit ? 'crit' : 'normal', SCREEN_W / 2, 300);
      game.audio?.play('sfx_chop_hit');
      if (doubled) this._log(`触发双倍伤害！造成 ${dmg}`);

      if (cs.lifeStealRate > 0) {
        hp = Math.min(cs.maxHp, hp + Math.floor(dmg * cs.lifeStealRate));
      }
      if (cs.hpRegen > 0) {
        hp = Math.min(cs.maxHp, hp + Math.floor(cs.maxHp * cs.hpRegen));
      }
      if (cs.slowChance > 0 && Math.random() < cs.slowChance) {
        slowTurns = cs.slowTurns;
        this._log('敌人被减速');
      }

      if (m.hp <= 0) {
        await this._animateMonsterDeath();
        break;
      }
      await this._delay(this._autoActive ? 120 : 260);

      // ---- 怪物出手 ----
      const mDmgRaw = m.atk * variance(COMBAT.MONSTER_DMG_VAR)
        * (slowTurns > 0 ? cs.slowMult : 1) * cs.dmgReduceMult;
      const def = Math.max(cs.def, cs.mdef);
      let mDmg = Math.max(1, Math.floor(mDmgRaw * (1 - def / (def + COMBAT.DEF_K))));
      if (shield > 0) {
        const absorbed = Math.min(shield, mDmg);
        shield -= absorbed;
        mDmg -= absorbed;
      }
      hp = Math.max(0, hp - mDmg);
      taken += mDmg;
      this._showDmg(mDmg, 'monster', SCREEN_W / 2, 620);
      game.audio?.play('sfx_chop_hit');

      if (cs.thornsRate > 0) {
        const back = Math.floor(mDmg * cs.thornsRate);
        if (back > 0) {
          m.hp = Math.max(0, m.hp - back);
          this._monsterBar.setValue(m.hp, m.maxHp);
        }
      }
      if (cs.thornsChance > 0 && Math.random() < cs.thornsChance) {
        const back = Math.floor(mDmg * cs.thornsMult);
        m.hp = Math.max(0, m.hp - back);
        this._monsterBar.setValue(m.hp, m.maxHp);
        this._log(`反伤 ${back}`);
      }
      if (slowTurns > 0) slowTurns--;
      if (critBuffTurns > 0) critBuffTurns--;

      if (m.hp <= 0) {
        await this._animateMonsterDeath();
        break;
      }
      if (hp <= 0) break;
      await this._delay(this._autoActive ? 120 : 260);
    }

    game.state.set('hp', Math.max(1, Math.min(cs.maxHp, hp)));
    game.state.set('qi', Math.max(0, Math.min(cs.maxQi, qi)));
    game.state.endBattle();

    const won = m.hp <= 0 && hp > 0;
    return { won, turns, dealt, taken, timeout: !won && hp > 0 && turns >= COMBAT.MAX_TURNS };
  }

  _elementMultiplier(playerElem, monsterElem) {
    const el = ELEMENTS[playerElem];
    if (!el) return 1;
    if (el.strong === monsterElem) return COMBAT.ELEMENT_STRONG_MULT;
    if (el.weak === monsterElem) return COMBAT.ELEMENT_WEAK_MULT;
    return 1;
  }

  _consumePendingSkill(qi) {
    const id = this._pendingSkill;
    if (!id) return null;
    const skill = SKILLS[id];
    if (!skill || !game.state.get('skills')[id]?.unlocked) return null;
    if (qi < skill.qiCost) return null;
    if (!this._autoActive) this._pendingSkill = null;
    return skill;
  }

  async _finishBattle(result, isAuto) {
    const m = this._monster;
    const layer = game.state.get('forgeLayer');
    const powerBefore = game.state.get('power');

    if (result.won) {
      // 文档 docs/game-design-balance.md §7 奖励公式
      const t = 1 + layer / 10;
      const gold = Math.floor(FORGE.GOLD_BASE * t * (m.isBoss ? 3 : 1));
      const exp = Math.floor(FORGE.EXP_BASE * Math.pow(t, 1.1) * (m.isBoss ? 3 : 1));
      const items = this._rollLoot(layer, m.isBoss);

      game.state.addGold(gold);
      game.state.addExp(exp);
      game.state.addKill();
      game.state.recordBattleIncome(gold, exp);
      const combo = game.state.addCombo();
      if (combo > 0 && combo % 20 === 0) game.audio?.play('sfx_combo_20');
      else if (combo > 0 && combo % 10 === 0) game.audio?.play('sfx_combo_10');
      game.state.recoverHp(COMBAT.WIN_HP_RECOVER);
      game.state.recoverQi(COMBAT.QI_REFUND_WIN);

      // 套装「10 连击额外 +1 淬炼石」
      const cs = game.state.getCombatStats();
      if (cs.comboRefineStone > 0 && combo > 0 && combo % 10 === 0) {
        game.state.addMaterial('refineStones', cs.comboRefineStone);
        this._log(`10 连击奖励：淬炼石 +${cs.comboRefineStone}`);
      }

      // 掉落入包：单次战斗的紫/橙装交给 LootScene 决定；自动战斗直接入包
      const rare = [];
      items.forEach(item => {
        if (!isAuto && (item.quality === 'purple' || item.quality === 'orange')) {
          rare.push(item);
          return;
        }
        const r = game.state.addToInventory(item);
        if (!r.added) {
          this._log(`背包已满，${item.name} 已自动分解`);
        }
      });

      if (m.isBoss) {
        game.state.recordStageBossCleared(layer);
        this._log(`击败阶段BOSS【${m.name}】！`);
        game.audio?.play('sfx_boss_enrage');
      }

      game.state.advanceForge();
      this._log(`第 ${layer} 层胜利：+${gold} 金币 +${exp} 经验（${result.turns} 回合）`);

      if (isAuto) {
        this._roundStats.gold += gold;
        this._roundStats.exp += exp;
        this._roundStats.kills += 1;
        this._roundStats.items.push(...items);
        if (items.some(i => i.quality === 'orange')) this._roundStats.orange += 1;
      }

      await this._initMonster();
      this._updateAllStats();

      if (!isAuto) {
        this._showBattleResult({
          won: true, layer, gold, exp, items, turns: result.turns,
          powerBefore, powerAfter: game.state.get('power'), rare,
        });
        if (rare.length > 0) {
          await this._delay(400);
          game.scene.goto('loot', { item: rare[0], from: 'forge' });
          return;
        }
        // 每 5 层一次构筑三选一（docs/01 §3.1.3）
        if (layer % 5 === 0) await this._maybeShowConstruction();
      }
    } else {
      // 失败：保留已获得材料与已穿戴装备，不发放本层首通奖励，不清进度（docs/01 §3.1.2 / D12）
      game.state.resetCombo();
      game.state.applyLoseHp();
      if (game.state.get('reviveArmed')) {
        game.state.set('reviveArmed', false);
        game.state.recoverQi(game.state.getChopQiCost());
        this._log('复活令生效：本次灵气已返还，可立即再战');
      }
      this._log(result.timeout
        ? `第 ${layer} 层超时未击杀（${result.turns} 回合）`
        : `第 ${layer} 层挑战失败，已保留全部材料与装备`);
      if (!isAuto) {
        this._showBattleResult({
          won: false, layer, turns: result.turns, items: [],
          powerBefore, powerAfter: game.state.get('power'), rare: [],
          hint: m.isBoss
            ? '阶段BOSS建议先提升装备与淬炼等级再挑战'
            : '建议强化装备、淬炼或选择防御类构筑',
        });
      }
      await this._initMonster();
      this._updateAllStats();
    }
  }

  /* ===================== 自动战斗 ===================== */

  _showAutoBattleSelector() {
    if (this._busy) return;
    if (this._autoActive) {
      this._stopAutoBattle();
      return;
    }
    const popup = new Container();
    const mask = new Graphics();
    mask.beginFill(0x000000, 0.6);
    mask.drawRect(0, 0, SCREEN_W, SCREEN_H);
    mask.endFill();
    mask.eventMode = 'static';
    popup.addChild(mask);

    const panel = createPanel(125, 420, 500, 380, '自动战斗');
    popup.addChild(panel.container);

    const tip = label('自动战斗期间掉落直接入包；橙装会提示', 15, '#cccccc');
    tip.position.set(30, 24);
    panel.content.addChild(tip);

    [5, 20, 50].forEach((rounds, i) => {
      const btn = createButton(`${rounds} 场`, 130, 60, { bg: COLORS.BLUE });
      btn.container.position.set(30 + i * 150, 90);
      btn.onClick(() => {
        popup.destroy({ children: true });
        this._startAutoBattle(rounds);
      });
      panel.content.addChild(btn.container);
    });

    const cancel = createButton('取消', 200, 56, { bg: COLORS.GRAY });
    cancel.container.position.set(150, 190);
    cancel.onClick(() => popup.destroy({ children: true }));
    panel.content.addChild(cancel.container);

    this.container.addChild(popup);
  }

  async _startAutoBattle(rounds) {
    if (this._busy || this._autoActive) return;
    this._autoActive = true;
    this._autoRounds = rounds;
    this._roundStats = { gold: 0, exp: 0, kills: 0, items: [], orange: 0 };
    this._setButtonsEnabled(false);
    this._log(`开始自动战斗 ${rounds} 场`);

    while (this._autoActive && this._autoRounds > 0 && !this._disposed) {
      if (game.state.get('qi') < game.state.getChopQiCost()) {
        this._log('灵气不足，自动战斗暂停');
        break;
      }
      this._busy = true;
      const result = await this._fight();
      this._busy = false;
      if (this._disposed) break;
      await this._finishBattle(result, true);
      if (!result.won) {
        this._log('挑战失败，自动战斗停止');
        break;
      }
      this._autoRounds--;
      this._updateAllStats();
      await this._delay(150);
    }

    const stats = this._roundStats;
    this._autoActive = false;
    this._setButtonsEnabled(true);
    if (!this._disposed && stats) this._showAutoSummary(stats);
  }

  _stopAutoBattle() {
    if (!this._autoActive) return;
    this._autoActive = false;
    this._autoRounds = 0;
    this._log('自动战斗已停止');
  }

  /* ===================== 动画与特效 ===================== */

  _showDmg(value, type, x, y) {
    const num = createDamageNumber(value, type === 'monster' ? 'normal' : type);
    this.container.addChild(num);
    num.startAnimation(x, y);
  }

  async _animateMonsterDeath() {
    if (!this._monsterSprite) return;
    const view = this._monsterSprite;
    for (let i = 0; i < 6; i++) {
      if (this._disposed || view.destroyed) return;
      view.alpha = 1 - i * 0.16;
      view.scale.x *= 0.94;
      view.scale.y *= 0.94;
      await this._delay(40);
    }
  }

  /* ===================== 掉落 ===================== */

  /** 掉落判定（保底按战斗次数，docs/02 §24.3；构筑与宠物影响品质） */
  _rollLoot(layer, isBoss = false) {
    const items = [];
    const cs = game.state.getCombatStats();
    const dropRate = LOOT.BASE_DROP_RATE + layer * LOOT.LAYER_DROP_BONUS + (game.state.get('lootBonus') || 0);
    const effectiveRate = Math.min(dropRate, 0.95);

    const pityPurple = game.state.get('pityPurple') || 0;
    const pityOrange = game.state.get('pityOrange') || 0;
    let pityQuality = null;
    if (pityOrange >= LOOT.PITY_ORANGE) pityQuality = 'orange';
    else if (pityPurple >= LOOT.PITY_PURPLE) pityQuality = 'purple';

    if (!pityQuality && Math.random() > effectiveRate) return items;

    let quality = pityQuality;
    if (!quality) {
      const w = game.state.getLootQualityWeights();
      const roll = Math.random();
      let acc = 0;
      quality = QUALITY_ORDER[QUALITY_ORDER.length - 1];
      for (const q of QUALITY_ORDER) {
        acc += w[q];
        if (roll < acc) {
          quality = q;
          break;
        }
      }
      // 掉落品质下限（宠物「暗影之魂」）：下限 +N 档
      const floor = Math.max(0, cs.dropQualityFloor || 0);
      if (floor > 0) {
        const idx = QUALITY_ORDER.indexOf(quality);
        quality = QUALITY_ORDER[Math.min(QUALITY_ORDER.length - 1, idx + floor)];
      }
      // 幸运符：下次掉落必定提升一个品质
      if (game.state.get('luckyNext')) {
        const idx = QUALITY_ORDER.indexOf(quality);
        quality = QUALITY_ORDER[Math.min(QUALITY_ORDER.length - 1, idx + 1)];
        game.state.set('luckyNext', false);
        this._log('幸运符生效：掉落品质提升一档');
      }
    }

    const pool = E_POOL.filter(e => e.quality === quality);
    if (pool.length === 0) return items;

    const template = pool[Math.floor(Math.random() * pool.length)];
    const item = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      ...template,
      power: template.basePower,
      equipped: false,
      refineLevel: 0,
    };
    items.push(item);

    if (quality === 'orange') {
      game.state.set('pityPurple', 0);
      game.state.set('pityOrange', 0);
      game.audio?.play('sfx_drop_orange');
      this._log(`掉落【${item.name}】！`);
    } else if (quality === 'purple') {
      game.state.set('pityPurple', 0);
      game.audio?.play('sfx_reward_claim');
    } else if (isBoss && quality !== 'white') {
      this._log(`BOSS 掉落：${item.name}`);
    }

    return items;
  }

  /* ===================== 结果展示 ===================== */

  _showBattleResult(result) {
    const popup = new Container();
    const mask = new Graphics();
    mask.beginFill(0x000000, 0.65);
    mask.drawRect(0, 0, SCREEN_W, SCREEN_H);
    mask.endFill();
    mask.eventMode = 'static';
    popup.addChild(mask);

    const panel = createPanel(95, 330, 560, 560, result.won ? '战斗胜利' : '挑战失败');
    popup.addChild(panel.container);

    let y = 20;
    const add = (text, size = 17, color = '#ffffff', bold = false) => {
      const t = label(text, size, color, bold);
      t.position.set(30, y);
      panel.content.addChild(t);
      y += size + 12;
      return t;
    };

    add(`第 ${result.layer} 层 · ${result.turns} 回合`, 18, '#ffc832', true);
    if (result.won) {
      add(`金币 +${result.gold} · 经验 +${result.exp}`, 17, '#44ff88');
      const powerDelta = result.powerAfter - result.powerBefore;
      add(`战力 ${result.powerBefore} → ${result.powerAfter}${powerDelta ? `（${powerDelta > 0 ? '+' : ''}${powerDelta}）` : ''}`, 16, '#9fe8ff');
      if (result.items.length > 0) {
        result.items.forEach(item => {
          const q = QUALITY[item.quality];
          add(`${q ? q.label : ''} ${item.name}`, 16, `#${(q ? q.color : 0xffffff).toString(16).padStart(6, '0')}`);
        });
      } else {
        add('本次无装备掉落', 16, '#888888');
      }
    } else {
      add(result.hint || '建议提升战力后再战', 16, '#ffb070');
      add('已保留全部材料与已穿戴装备', 15, '#cccccc');
    }

    const next = this._layerInfo(game.state.get('forgeLayer'));
    add(`下一层目标：第 ${game.state.get('forgeLayer')} 层${next.isBoss ? ` · 阶段BOSS【${next.boss.name}】` : ` · ${next.data.name}`}`, 15, '#ffd27f');
    const tags = game.state.getBuildTags().filter(t => t.active).map(t => t.name);
    add(`激活流派：${tags.length ? tags.join('、') : '无（装备词条/套装/构筑命中 2 类可激活）'}`, 14, '#c8a2ff');

    const ok = createButton('确定', 220, 60, { bg: COLORS.GOLD });
    ok.container.position.set(170, 440);
    ok.onClick(() => popup.destroy({ children: true }));
    panel.content.addChild(ok.container);

    this.container.addChild(popup);
    this._resultPopup = popup;
  }

  _showAutoSummary(stats) {
    const popup = new Container();
    const mask = new Graphics();
    mask.beginFill(0x000000, 0.65);
    mask.drawRect(0, 0, SCREEN_W, SCREEN_H);
    mask.endFill();
    mask.eventMode = 'static';
    popup.addChild(mask);

    const panel = createPanel(95, 360, 560, 480, '自动战斗结算');
    popup.addChild(panel.container);

    let y = 20;
    const add = (text, size = 17, color = '#ffffff') => {
      const t = label(text, size, color);
      t.position.set(30, y);
      panel.content.addChild(t);
      y += size + 12;
    };
    add(`击杀 ${stats.kills} 只`, 18, '#ffc832');
    add(`金币 +${stats.gold} · 经验 +${stats.exp}`, 17, '#44ff88');
    add(`装备掉落 ${stats.items.length} 件（橙装 ${stats.orange} 件）`, 16, '#9fe8ff');
    add(`背包 ${game.state.get('inventory').length}/${INVENTORY.MAX}`, 15, '#cccccc');
    const byQuality = {};
    stats.items.forEach(i => { byQuality[i.quality] = (byQuality[i.quality] || 0) + 1; });
    Object.entries(byQuality).forEach(([q, n]) => {
      const def = QUALITY[q];
      add(`${def ? def.label : q} × ${n}`, 15, `#${(def ? def.color : 0xffffff).toString(16).padStart(6, '0')}`);
    });

    const ok = createButton('确定', 220, 60, { bg: COLORS.GOLD });
    ok.container.position.set(170, 360);
    ok.onClick(() => popup.destroy({ children: true }));
    panel.content.addChild(ok.container);

    this.container.addChild(popup);
  }

  /* ===================== 构筑三选一 ===================== */

  async _maybeShowConstruction() {
    const pool = game.state.getConstructionPool(CONSTRUCTION.CHOICE_COUNT);
    if (pool.length === 0) return;
    await this._showConstructionPopup(pool);
  }

  _showConstructionPopup(pool) {
    return new Promise(resolve => {
      const popup = new Container();
      const mask = new Graphics();
      mask.beginFill(0x000000, 0.7);
      mask.drawRect(0, 0, SCREEN_W, SCREEN_H);
      mask.endFill();
      mask.eventMode = 'static';
      popup.addChild(mask);

      const panel = createPanel(60, 300, 630, 620, '构筑三选一');
      popup.addChild(panel.container);

      const tip = label('构筑只影响今日（每日 0 点重置）', 15, '#ffb070');
      tip.position.set(30, 20);
      panel.content.addChild(tip);

      const timerText = label('', 18, '#ffffff', true);
      timerText.position.set(30, 48);
      panel.content.addChild(timerText);

      let remain = AUTO_PICK_SECONDS;
      const newbie = (game.state.get('buildChoiceCount') || 0) < CONSTRUCTION.NEWBIE_AUTO_RECOMMEND_TIMES;
      let picked = false;

      const finish = (choice, auto) => {
        if (picked) return;
        picked = true;
        if (this._constructionTimer) clearInterval(this._constructionTimer);
        this._constructionTimer = null;
        game.state.applyConstruction(choice);
        game.audio?.play('sfx_choice_select');
        this._log(`${auto ? '自动选择' : '选择'}构筑【${choice.name}】${choice.desc}`);
        popup.destroy({ children: true });
        this._updateAllStats();
        resolve();
      };

      pool.forEach((choice, i) => {
        const card = createCard(30, 90 + i * 150, 570, 135);
        card.eventMode = 'static';
        card.cursor = 'pointer';
        card.on('pointertap', () => finish(choice, false));

        const icon = label(choice.icon, 48);
        icon.position.set(24, 30);
        card.addChild(icon);

        const name = label(choice.name, 22, '#ffc832', true);
        name.position.set(100, 22);
        card.addChild(name);

        const desc = label(choice.desc, 17, '#ffffff');
        desc.position.set(100, 58);
        card.addChild(desc);

        if (choice.recommended) {
          const badge = label('推荐', 15, '#44ff88', true);
          badge.position.set(470, 24);
          card.addChild(badge);
        }
        panel.content.addChild(card);
      });

      const hint = label(
        newbie ? '新手期：超时自动选择推荐项' : '超时将自动选择一项',
        14, '#888888'
      );
      hint.position.set(30, 560);
      panel.content.addChild(hint);

      const tick = () => {
        timerText.text = `${remain} 秒后自动选择`;
        if (remain <= 0) {
          const target = pool.find(c => c.recommended) || pool[Math.floor(Math.random() * pool.length)];
          finish(target, true);
          return;
        }
        remain--;
      };
      tick();
      this._constructionTimer = setInterval(tick, 1000);

      this.container.addChild(popup);
    });
  }

  /* ===================== 技能 ===================== */

  _showSkillPopup() {
    const popup = new Container();
    const mask = new Graphics();
    mask.beginFill(0x000000, 0.65);
    mask.drawRect(0, 0, SCREEN_W, SCREEN_H);
    mask.endFill();
    mask.eventMode = 'static';
    popup.addChild(mask);

    const panel = createPanel(95, 300, 560, 620, '技能');
    popup.addChild(panel.container);

    const skills = game.state.get('skills');
    const qi = game.state.get('qi');
    let y = 20;
    Object.values(SKILLS).forEach(skill => {
      const unlocked = !!skills[skill.id]?.unlocked;
      const card = createCard(30, y, 500, 110);
      const icon = label(skill.icon, 40);
      icon.position.set(20, 24);
      card.addChild(icon);
      // 技能占位图（异步）：成功时盖住 emoji，失败 / 弹窗已销毁时保留 emoji
      const skillUrl = ASSETS.SKILL_IMAGES[skill.id];
      if (skillUrl) {
        game.assets.createSprite(skillUrl, { width: 48, height: 48 })
          .then((sprite) => {
            if (this._disposed || card.destroyed) {
              sprite.destroy();
              return;
            }
            sprite.position.set(20, 22);
            sprite.eventMode = 'none';
            card.addChildAt(sprite, card.getChildIndex(icon));
            icon.visible = false;
          })
          .catch(() => {});
      }
      const name = label(`${skill.name}（灵气 ${skill.qiCost}）`, 19, unlocked ? '#ffc832' : '#777777', true);
      name.position.set(84, 18);
      card.addChild(name);
      const desc = label(unlocked ? skill.desc : `熔炉第 ${skill.unlockLayer} 层解锁`, 15, unlocked ? '#ffffff' : '#666666');
      desc.position.set(84, 52);
      card.addChild(desc);

      if (unlocked) {
        const btn = createButton(qi >= skill.qiCost ? '准备' : '灵气不足', 120, 44, {
          bg: qi >= skill.qiCost ? COLORS.PURPLE : COLORS.GRAY,
        });
        btn.container.position.set(360, 34);
        btn.onClick(() => {
          if (game.state.get('qi') < skill.qiCost) return;
          this._pendingSkill = skill.id;
          this._log(`已准备技能【${skill.name}】，下一场战斗施放`);
          popup.destroy({ children: true });
        });
        card.addChild(btn.container);
      }
      panel.content.addChild(card);
      y += 120;
    });

    const close = createButton('关闭', 200, 54, { bg: COLORS.GRAY });
    close.container.position.set(180, 540);
    close.onClick(() => popup.destroy({ children: true }));
    panel.content.addChild(close.container);

    this.container.addChild(popup);
  }

  /* ===================== 属性 ===================== */

  _showStatsPopup() {
    const popup = new Container();
    const mask = new Graphics();
    mask.beginFill(0x000000, 0.65);
    mask.drawRect(0, 0, SCREEN_W, SCREEN_H);
    mask.endFill();
    mask.eventMode = 'static';
    popup.addChild(mask);

    const panel = createPanel(70, 220, 610, 800, '角色属性');
    popup.addChild(panel.container);

    const s = game.state.snapshot();
    const st = game.state.getStats();
    const cs = game.state.getCombatStats();
    const rebirth = game.state.getRebirthInfo();

    let y = 20;
    const add = (text, size = 16, color = '#ffffff') => {
      const t = label(text, size, color);
      t.position.set(28, y);
      panel.content.addChild(t);
      y += size + 10;
      return t;
    };

    add(`${s.displayName} · ${rebirth.name} · Lv.${s.level}`, 20, '#ffc832');
    add(`战力 ${s.power}（物攻 ${st.atk} / 魔攻 ${st.matk}）`, 16);
    add(`防御 ${st.def} / ${st.mdef} · 生命 ${st.maxHp} · 真气 ${st.maxQi}`, 16);
    add(`暴击率 ${(st.critRate * 100).toFixed(1)}% · 暴击伤害 ${(st.critDmgMult * 100).toFixed(0)}%`, 16);
    add(`减伤 ${(st.dmgReduce * 100).toFixed(0)}% · 吸血 ${(st.lifeSteal * 100).toFixed(0)}% · 反伤 ${(st.thorns * 100).toFixed(0)}%`, 16);
    add(`元素 ${ELEMENTS[s.element]?.icon || ''}${ELEMENTS[s.element]?.name || ''}系 · 元素伤害 ${st.elemAtk} · 元素抗性 ${st.elemRes}`, 16, '#9fe8ff');
    add(`连击 ${s.comboCount}/${cs.comboCap} · 最高连击 ${s.maxCombo}`, 16, '#ffd27f');

    add('—— 今日构筑 ——', 17, '#ffb070');
    const builds = [
      ['攻击', s.atkBonus], ['暴击率', s.critBonus], ['暴击伤害', s.critDmgBonus],
      ['火系伤害', s.fireBonus], ['吸血', s.lifeSteal], ['减伤', s.dmgReduce],
      ['回血', s.hpRegen], ['反伤', s.thornsDmg], ['掉落率', s.lootBonus],
      ['高品质掉落', s.qualityBonus], ['金币', s.goldBonus], ['淬炼保护', s.refineSave],
    ].filter(([, v]) => v > 0).map(([k, v]) => `${k}+${Math.round(v * 100)}%`);
    add(builds.length ? builds.join(' · ') : '暂无（每 5 层三选一）', 15, '#cccccc');

    add('—— 装备流派 ——', 17, '#c8a2ff');
    game.state.getBuildTags().forEach(tag => {
      add(`${tag.icon} ${tag.name}：${tag.active ? `已激活（${tag.sources.join('+')}）` : tag.hint}`, 15,
        tag.active ? '#44ff88' : '#888888');
    });

    add('—— 套装 ——', 17, '#ffb070');
    if (st.activeSets.length === 0) add('未激活套装效果', 15, '#888888');
    st.activeSets.forEach(a => add(`${a.name} ${a.required} 件：${a.desc}`, 15, '#44ff88'));

    add('—— 材料 ——', 17, '#ffb070');
    const mats = ['refineStones', 'elementStones', 'soulStoneShards', 'soulStones', 'skyStoneShards',
      'skyStones', 'lingyunShards', 'lingyunStones', 'wingFeathers', 'tribulationPills']
      .map(k => `${MATERIALS[k].icon}${MATERIALS[k].name} ${s[k] || 0}`);
    add(mats.join('  '), 14, '#cccccc');

    const close = createButton('关闭', 200, 54, { bg: COLORS.GRAY });
    close.container.position.set(205, 700);
    close.onClick(() => popup.destroy({ children: true }));
    panel.content.addChild(close.container);

    this.container.addChild(popup);
  }
}
