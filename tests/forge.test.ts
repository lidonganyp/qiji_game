import { describe, expect, it } from "vitest";
import { resolveForgeChoice, type ForgeChoice } from "../shared/domain/forge.js";
import { deterministicUnit, pickWeightedIndex } from "../shared/domain/random.js";

const choices: ForgeChoice[] = [
  { choiceId: "choice_attack_001", choiceType: "attack", weight: 10 },
  { choiceId: "choice_drop_001", choiceType: "drop", weight: 5 },
  { choiceId: "choice_refine_001", choiceType: "refine", weight: 1 }
];

describe("shared/domain forge choice resolution", () => {
  it("keeps manual player selection authoritative", () => {
    expect(
      resolveForgeChoice({
        choices,
        seed: "run-001",
        selectedChoiceId: "choice_drop_001",
        recommendedChoiceId: "choice_attack_001",
        timedOut: true
      })
    ).toEqual({ choiceId: "choice_drop_001", source: "manual" });
  });

  it("uses the recommended option on timeout", () => {
    expect(
      resolveForgeChoice({
        choices,
        seed: "run-001",
        recommendedChoiceId: "choice_refine_001",
        timedOut: true
      })
    ).toEqual({ choiceId: "choice_refine_001", source: "recommended_timeout" });
  });

  it("falls back to deterministic weighted selection", () => {
    const first = resolveForgeChoice({ choices, seed: "role-1:stage-1:run-3" });
    const second = resolveForgeChoice({ choices, seed: "role-1:stage-1:run-3" });

    expect(second).toEqual(first);
    expect(first.source).toBe("deterministic_weighted");
  });

  it("does not accept malformed choice pools", () => {
    expect(() =>
      resolveForgeChoice({ choices: choices.slice(0, 2), seed: "run-001" })
    ).toThrow("exactly three choices");
  });
});

describe("shared/domain deterministic random helpers", () => {
  it("is stable for the same seed", () => {
    expect(deterministicUnit("same-seed")).toBe(deterministicUnit("same-seed"));
  });

  it("rejects non-positive weighted entries", () => {
    expect(() => pickWeightedIndex([{ weight: 1 }, { weight: 0 }], "seed")).toThrow(
      "positive"
    );
  });
});

