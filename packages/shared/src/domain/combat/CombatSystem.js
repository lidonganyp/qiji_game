/**
 * CombatSystem - Pure combat engine for MU Online-style RPG
 *
 * Takes state in, returns structured results out. No side effects.
 * All randomness uses Math.random().
 */

import { COMBAT, LOOT } from '../../config/constants.js';
import { M_DATA, ELEMENTS, SKILLS } from '../../config/data.js';

export class CombatSystem {

  /**
   * Creates a monster scaled to the given forge layer.
   *
   * @param {number} forgeLayer - Current forge layer (1-based)
   * @returns {{ name: string, emoji: string, hp: number, maxHp: number, power: number, desc: string, element: string, level: number }}
   */
  generateMonster(forgeLayer) {
    const index = Math.min(forgeLayer - 1, M_DATA.length - 1);
    const base = M_DATA[index];
    const scaling = forgeLayer - 1;

    return {
      name: base.name,
      emoji: base.emoji,
      hp: base.baseHp + scaling * 80,
      maxHp: base.baseHp + scaling * 80,
      power: base.basePower + scaling * 30,
      desc: base.desc,
      element: base.element,
      level: base.level,
    };
  }

  /**
   * Runs a complete battle between the player and a monster.
   *
   * @param {object} playerState - Player combat stats
   * @param {number}  playerState.hp         - Current HP
   * @param {number}  playerState.maxHp      - Maximum HP
   * @param {number}  playerState.power      - Attack power
   * @param {string}  playerState.element    - Player element key
   * @param {number}  [playerState.critRate]         - Bonus crit rate (default 0)
   * @param {number}  [playerState.critDmgMult]      - Crit damage multiplier (default COMBAT.CRIT_DMG_MULT)
   * @param {number}  [playerState.atkMult]          - Attack multiplier (default 1)
   * @param {number}  [playerState.dmgReduceMult]    - Damage reduction multiplier (default 1)
   * @param {number}  [playerState.lifeStealRate]    - Life steal rate (default 0)
   * @param {number}  [playerState.thornsRate]       - Thorns reflect rate (default 0)
   * @param {number}  [playerState.pendingDmg]       - Pre-battle skill damage multiplier
   * @param {number}  [playerState.critBuff]         - Pre-battle crit rate buff
   * @param {number}  [playerState.critBuffTurns]    - Remaining crit buff turns
   * @param {boolean} [playerState.shieldActive]     - Shield active from skill
   * @param {object}  monster - Monster from generateMonster()
   * @param {object}  [options={}]
   * @param {number}  [options.elementMult]  - Override element multiplier
   * @returns {object} BattleResult
   */
  doBattle(playerState, monster, options = {}) {
    const pAtkMult       = playerState.atkMult       ?? 1;
    const pDmgReduce     = playerState.dmgReduceMult ?? 1;
    const pLifeSteal     = playerState.lifeStealRate ?? 0;
    const pThorns        = playerState.thornsRate    ?? 0;
    const pCritRate      = (playerState.critRate     ?? 0)
                         + (playerState.critBuff     ?? 0);
    const pCritDmgMult   = playerState.critDmgMult   ?? COMBAT.CRIT_DMG_MULT;
    const elementMult    = options.elementMult
      ?? this.calculateElementMultiplier(playerState.element, monster.element);

    let pHp          = playerState.hp;
    let mHp          = monster.hp;
    let shieldActive = playerState.shieldActive ?? false;
    let pendingDmg   = playerState.pendingDmg   ?? 0;
    let critBuffTurns = playerState.critBuffTurns ?? (playerState.critBuff > 0 ? 3 : 0);

    const turns = [];
    let totalDamageDealt = 0;
    let totalDamageTaken = 0;
    let totalHealed      = 0;
    let critCount        = 0;
    let comboTurns       = 0;
    let maxCombo         = 0;
    let currentCombo     = 0;

    for (let turn = 1; turn <= COMBAT.MAX_TURNS; turn++) {

      // --- Player attack ---
      const variance = COMBAT.PLAYER_DMG_VAR[0]
        + Math.random() * (COMBAT.PLAYER_DMG_VAR[1] - COMBAT.PLAYER_DMG_VAR[0]);
      let playerDmg = Math.floor(
        playerState.power * variance * pAtkMult * elementMult
      );

      // Apply pre-battle skill multiplier (first turn only)
      if (pendingDmg > 0) {
        playerDmg = Math.floor(playerDmg * pendingDmg);
        pendingDmg = 0;
      }

      // Crit check
      const effectiveCritRate = pCritRate + (critBuffTurns > 0 ? (playerState.critBuff ?? 0) : 0);
      const playerCrit = Math.random() < effectiveCritRate;
      if (playerCrit) {
        playerDmg = Math.floor(playerDmg * pCritDmgMult);
        critCount++;
        currentCombo++;
        if (currentCombo > maxCombo) {
          maxCombo = currentCombo;
        }
      } else {
        currentCombo = 0;
      }

      mHp -= playerDmg;
      totalDamageDealt += playerDmg;

      // --- Monster attack ---
      const mVariance = COMBAT.MONSTER_DMG_VAR[0]
        + Math.random() * (COMBAT.MONSTER_DMG_VAR[1] - COMBAT.MONSTER_DMG_VAR[0]);
      let monsterDmg = Math.floor(
        monster.power * mVariance * pDmgReduce
      );

      // Shield halves incoming damage
      if (shieldActive) {
        monsterDmg = Math.floor(monsterDmg * 0.5);
      }

      pHp -= monsterDmg;
      totalDamageTaken += monsterDmg;

      // --- Life steal ---
      let playerHeal = 0;
      if (pLifeSteal > 0) {
        playerHeal = Math.floor(playerDmg * pLifeSteal);
        pHp = Math.min(pHp + playerHeal, playerState.maxHp);
        totalHealed += playerHeal;
      }

      // --- Thorns ---
      let thornsDmg = 0;
      if (pThorns > 0) {
        thornsDmg = Math.floor(monsterDmg * pThorns);
        mHp -= thornsDmg;
        totalDamageDealt += thornsDmg;
      }

      // --- Crit buff countdown ---
      if (critBuffTurns > 0) {
        critBuffTurns--;
      }

      // --- Log ---
      turns.push({
        turn,
        playerDmg,
        playerCrit,
        monsterDmg,
        playerHeal,
        thornsDmg,
        shieldActive,
      });

      // --- Outcome ---
      const won = mHp <= 0;
      if (won || pHp <= 0) {
        return {
          won,
          turns,
          playerHpLeft: Math.max(pHp, 0),
          monsterHpLeft: Math.max(mHp, 0),
          totalDamageDealt,
          totalDamageTaken,
          totalHealed,
          critCount,
          goldReward: 0,
          expReward: 0,
          qiRefund: won ? COMBAT.QI_REFUND_WIN : 0,
          lootDrop: false,
          comboTurns: maxCombo,
        };
      }
    }

    // 20-turn limit - player loses
    return {
      won: false,
      turns,
      playerHpLeft: Math.max(pHp, 0),
      monsterHpLeft: Math.max(mHp, 0),
      totalDamageDealt,
      totalDamageTaken,
      totalHealed,
      critCount,
      goldReward: 0,
      expReward: 0,
      qiRefund: 0,
      lootDrop: false,
      comboTurns: maxCombo,
    };
  }

  /**
   * Applies a skill effect before battle begins.
   * Returns a new pending state (immutable - does not mutate playerState).
   *
   * @param {string} skillId    - Skill key from SKILLS
   * @param {object} playerState - Current player state
   * @returns {{ pendingDmg: number, critBuff: number, critBuffTurns: number, shieldActive: boolean, hpHealed: number }}
   */
  applySkill(skillId, playerState) {
    const skill = SKILLS[skillId];
    if (!skill) {
      return { pendingDmg: 0, critBuff: 0, critBuffTurns: 0, shieldActive: false, hpHealed: 0 };
    }

    const result = {
      pendingDmg: 0,
      critBuff: 0,
      critBuffTurns: 0,
      shieldActive: false,
      hpHealed: 0,
    };

    switch (skillId) {
      case 'slash':
        result.pendingDmg = skill.dmgMult;   // 1.5
        break;

      case 'heal': {
        const healAmount = Math.floor(playerState.maxHp * skill.healPct); // 30%
        result.hpHealed = healAmount;
        break;
      }

      case 'crit':
        result.critBuff = skill.critBuff;       // 0.25
        result.critBuffTurns = 3;
        break;

      case 'fireball':
        result.pendingDmg = skill.dmgMult;   // 2.0
        break;

      case 'shield':
        result.shieldActive = true;
        break;

      case 'thunder':
        result.pendingDmg = skill.dmgMult;   // 3.0
        break;

      default:
        break;
    }

    return result;
  }

  /**
   * Calculates gold and exp rewards for clearing a forge layer.
   *
   * @param {number} forgeLayer - Layer cleared
   * @param {number} [goldBonus=0] - Fractional gold bonus (e.g. 0.15 = +15%)
   * @returns {{ gold: number, exp: number }}
   */
  calculateRewards(forgeLayer, goldBonus = 0) {
    const gold = Math.floor((10 + forgeLayer * 5) * (1 + goldBonus));
    const exp  = 20 + forgeLayer * 5;
    return { gold, exp };
  }

  /**
   * Determines whether loot drops and its quality.
   *
   * @param {number}  forgeLayer   - Current forge layer
   * @param {number}  lootBonus    - Fractional loot rate bonus
   * @param {boolean} luckyNext    - Lucky charm guarantees a drop
   * @param {number}  pityCount    - Fights since last quality drop
   * @returns {{ shouldDrop: boolean, quality: string, newPityCount: number }}
   */
  calculateLootChance(forgeLayer, lootBonus, luckyNext, pityCount) {
    const newPityCount = pityCount + 1;

    // Effective drop rate
    let dropRate = LOOT.BASE_DROP_RATE
      + forgeLayer * LOOT.LAYER_DROP_BONUS
      + lootBonus;
    dropRate = Math.min(dropRate, 1);

    // Lucky charm = guaranteed drop
    const shouldDrop = luckyNext || Math.random() < dropRate;

    if (!shouldDrop) {
      return { shouldDrop: false, quality: 'white', newPityCount };
    }

    // Quality thresholds (按 docs/02 §7.2 权重 60/20/10/8/2 逐档累加)
    const w = LOOT.QUALITY_WEIGHTS;
    const QUALITY_RATES = {
      orange: w.orange,
      purple: w.orange + w.purple,
      blue:   w.orange + w.purple + w.blue,
      green:  w.orange + w.purple + w.blue + w.green,
    };

    // Pity system: guaranteed quality floors
    let pityMinQuality = null;
    if (newPityCount >= LOOT.PITY_ORANGE) {
      pityMinQuality = 'orange';
    } else if (newPityCount >= LOOT.PITY_PURPLE) {
      pityMinQuality = 'purple';
    }

    // Roll quality
    const roll = Math.random();
    let quality = 'white';
    if      (roll < QUALITY_RATES.orange) quality = 'orange';
    else if (roll < QUALITY_RATES.purple) quality = 'purple';
    else if (roll < QUALITY_RATES.blue)   quality = 'blue';
    else if (roll < QUALITY_RATES.green)  quality = 'green';

    // Enforce pity minimum
    const qualityOrder = ['white', 'green', 'blue', 'purple', 'orange'];
    if (pityMinQuality && qualityOrder.indexOf(quality) < qualityOrder.indexOf(pityMinQuality)) {
      quality = pityMinQuality;
    }

    // Reset pity on meaningful quality drop (blue or better)
    const finalPity = qualityOrder.indexOf(quality) >= qualityOrder.indexOf('blue')
      ? 0
      : newPityCount;

    return { shouldDrop: true, quality, newPityCount: finalPity };
  }

  /**
   * Calculates element damage multiplier.
   *
   * @param {string} playerElement  - Player element key
   * @param {string} monsterElement - Monster element key
   * @returns {number} 1.3 (strong), 0.7 (weak), or 1.0 (neutral)
   */
  calculateElementMultiplier(playerElement, monsterElement) {
    const pData = ELEMENTS[playerElement];
    if (!pData) return 1.0;

    if (pData.strong === monsterElement) return COMBAT.ELEMENT_STRONG_MULT;
    if (pData.weak === monsterElement)   return COMBAT.ELEMENT_WEAK_MULT;
    return 1.0;
  }
}
