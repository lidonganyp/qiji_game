import { deterministicUnit } from "./random.js";

export interface CombatUnit {
  hp: number;
  maxHp: number;
  atk: number;
  matk: number;
  def: number;
  mdef: number;
  critRate: number;
  critDmg: number;
  leechRate: number;
  elementAtk: Record<string, number>;
  elementRes: Record<string, number>;
}

export interface CombatResult {
  winner: "player" | "monster";
  playerHpRemaining: number;
  monsterHpRemaining: number;
  totalDamageDealt: number;
  totalDamageTaken: number;
  critCount: number;
  leechAmount: number;
  turns: number;
  events: CombatEvent[];
}

export interface CombatEvent {
  turn: number;
  actor: "player" | "monster";
  action: string;
  damage: number;
  isCrit: boolean;
  leechAmount: number;
  targetHpAfter: number;
}

export interface CombatInput {
  player: CombatUnit;
  monster: CombatUnit;
  seed: string;
  maxTurns: number;
  playerAttackInterval: number;
  monsterAttackInterval: number;
}

export function createDefaultCombatUnit(overrides?: Partial<CombatUnit>): CombatUnit {
  return {
    hp: 100,
    maxHp: 100,
    atk: 10,
    matk: 0,
    def: 5,
    mdef: 5,
    critRate: 0.05,
    critDmg: 1.5,
    leechRate: 0,
    elementAtk: {},
    elementRes: {},
    ...overrides
  };
}

export function resolveCombat(input: CombatInput): CombatResult {
  const player = { ...input.player };
  const monster = { ...input.monster };
  const events: CombatEvent[] = [];
  let totalDamageDealt = 0;
  let totalDamageTaken = 0;
  let critCount = 0;
  let leechAmount = 0;
  let turn = 0;

  while (turn < input.maxTurns && player.hp > 0 && monster.hp > 0) {
    turn += 1;

    if (turn % input.playerAttackInterval === 0) {
      const playerEvent = resolveAttack(
        player,
        monster,
        `${input.seed}:p:${turn}`,
        "player",
        turn
      );
      events.push(playerEvent);
      totalDamageDealt += playerEvent.damage;
      if (playerEvent.isCrit) critCount += 1;
      leechAmount += playerEvent.leechAmount;
      player.hp = Math.min(player.maxHp, player.hp + playerEvent.leechAmount);

      if (monster.hp <= 0) break;
    }

    if (turn % input.monsterAttackInterval === 0) {
      const monsterEvent = resolveAttack(
        monster,
        player,
        `${input.seed}:m:${turn}`,
        "monster",
        turn
      );
      events.push(monsterEvent);
      totalDamageTaken += monsterEvent.damage;

      if (player.hp <= 0) break;
    }
  }

  return {
    winner: player.hp > 0 ? "player" : "monster",
    playerHpRemaining: Math.max(0, player.hp),
    monsterHpRemaining: Math.max(0, monster.hp),
    totalDamageDealt,
    totalDamageTaken,
    critCount,
    leechAmount,
    turns: turn,
    events
  };
}

function resolveAttack(
  attacker: CombatUnit,
  defender: CombatUnit,
  seed: string,
  actor: "player" | "monster",
  turn: number
): CombatEvent {
  const roll = deterministicUnit(seed);
  const isCrit = roll < attacker.critRate;

  const rawAtk = attacker.atk + attacker.matk;
  const rawDef = defender.def + defender.mdef;
  const baseDamage = Math.max(1, rawAtk - rawDef * 0.5);

  const damage = isCrit
    ? Math.floor(baseDamage * attacker.critDmg)
    : Math.floor(baseDamage);

  const actualDamage = Math.min(damage, defender.hp);
  defender.hp -= actualDamage;

  const leech = isCrit ? Math.floor(actualDamage * attacker.leechRate) : 0;

  return {
    turn,
    actor,
    action: isCrit ? "crit" : "attack",
    damage: actualDamage,
    isCrit,
    leechAmount: leech,
    targetHpAfter: Math.max(0, defender.hp)
  };
}

export function calculateCombatPower(unit: CombatUnit): number {
  const offensivePower =
    (unit.atk + unit.matk) * (1 + unit.critRate * (unit.critDmg - 1));
  const defensivePower = (unit.def + unit.mdef) * 1.2 + unit.maxHp * 0.5;
  const sustainPower = unit.leechRate * offensivePower * 0.3;

  return Math.floor(offensivePower + defensivePower + sustainPower);
}

export function applyElementDamage(
  baseDamage: number,
  attackerElement: string,
  defenderResists: Record<string, number>
): number {
  const resist = defenderResists[attackerElement] ?? 0;
  const multiplier = 1 - Math.max(-0.5, Math.min(0.75, resist));
  return Math.floor(baseDamage * multiplier);
}

export function getElementWeaknessMultiplier(
  attackElement: string,
  monsterElement: string
): number {
  const weaknessMap: Record<string, Record<string, number>> = {
    fire: { ice: 1.5, wind: 0.75 },
    ice: { fire: 0.75, thunder: 1.5 },
    thunder: { ice: 0.75, dark: 1.5 },
    wind: { fire: 1.5, thunder: 0.75 },
    dark: { light: 1.5, thunder: 0.75 },
    light: { dark: 1.5, fire: 0.75 }
  };

  if (attackElement === "none" || monsterElement === "none") return 1.0;
  return weaknessMap[attackElement]?.[monsterElement] ?? 1.0;
}
