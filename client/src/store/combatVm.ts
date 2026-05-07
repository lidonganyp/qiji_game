import type { CombatUnit, CombatResult, CombatInput } from "../../../shared/domain/combat.js";

export interface CombatAdapter {
  resolve(input: CombatInput): CombatResult;
}

export interface CombatVmState {
  lastResult: CombatResult | null;
  history: CombatResult[];
  errorCode?: string;
}

export class CombatVm {
  private state: CombatVmState = { lastResult: null, history: [] };

  constructor(private readonly adapter: CombatAdapter) {}

  snapshot(): CombatVmState {
    return { ...this.state, history: [...this.state.history] };
  }

  resolve(player: CombatUnit, monster: CombatUnit, seed: string): CombatVmState {
    const result = this.adapter.resolve({
      player,
      monster,
      seed,
      maxTurns: 100,
      playerAttackInterval: 1000,
      monsterAttackInterval: 1500,
    });
    this.state = {
      lastResult: result,
      history: [...this.state.history, result],
    };
    return this.snapshot();
  }
}
