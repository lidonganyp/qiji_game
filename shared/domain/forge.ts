import { pickWeightedIndex } from "./random.js";

export type ForgeChoiceType = "attack" | "defense" | "drop" | "refine" | "utility";
export type ForgeChoiceSource = "manual" | "recommended_timeout" | "deterministic_weighted";

export interface ForgeChoice {
  choiceId: string;
  choiceType: ForgeChoiceType;
  weight: number;
}

export interface ResolveForgeChoiceInput {
  choices: readonly ForgeChoice[];
  seed: string;
  selectedChoiceId?: string;
  recommendedChoiceId?: string;
  timedOut?: boolean;
}

export interface ResolveForgeChoiceResult {
  choiceId: string;
  source: ForgeChoiceSource;
}

export function resolveForgeChoice(
  input: ResolveForgeChoiceInput
): ResolveForgeChoiceResult {
  if (input.choices.length !== 3) {
    throw new Error("forge choice resolution expects exactly three choices");
  }

  if (input.selectedChoiceId) {
    assertChoiceExists(input.choices, input.selectedChoiceId);
    return { choiceId: input.selectedChoiceId, source: "manual" };
  }

  if (input.timedOut && input.recommendedChoiceId) {
    assertChoiceExists(input.choices, input.recommendedChoiceId);
    return { choiceId: input.recommendedChoiceId, source: "recommended_timeout" };
  }

  const index = pickWeightedIndex(input.choices, input.seed);
  return {
    choiceId: input.choices[index].choiceId,
    source: "deterministic_weighted"
  };
}

function assertChoiceExists(choices: readonly ForgeChoice[], choiceId: string): void {
  if (!choices.some((choice) => choice.choiceId === choiceId)) {
    throw new Error(`unknown forge choice: ${choiceId}`);
  }
}

