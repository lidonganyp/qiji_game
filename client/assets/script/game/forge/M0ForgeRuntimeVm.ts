import type { M0ForgePrototypeSnapshot } from "./M0ForgePrototypeViewComp";

type RuntimeStatus = "idle" | "entered" | "chosen" | "completed" | "error";

export class M0ForgeRuntimeVm {
    private state: M0ForgePrototypeSnapshot = {
        status: "idle",
        choices: [],
        rewards: [],
        eventNames: []
    };

    snapshot(): M0ForgePrototypeSnapshot {
        return {
            ...this.state,
            choices: [...this.state.choices],
            rewards: [...this.state.rewards],
            eventNames: [...this.state.eventNames]
        };
    }

    enter(): M0ForgePrototypeSnapshot {
        this.state = {
            status: "entered" satisfies RuntimeStatus,
            stageNo: 1,
            durationSec: 30,
            recommendedChoiceId: "forge_choice_thunder_001",
            selectedChoiceId: undefined,
            choices: [
                {
                    choiceId: "forge_choice_thunder_001",
                    textKey: "雷霆淬炼",
                    recommended: true
                },
                {
                    choiceId: "forge_choice_drop_001",
                    textKey: "寒冰锻打",
                    recommended: false
                },
                {
                    choiceId: "forge_choice_refine_001",
                    textKey: "精气炼化",
                    recommended: false
                }
            ],
            rewards: [],
            eventNames: ["forge_run_enter"]
        };

        return this.snapshot();
    }

    chooseRecommended(): M0ForgePrototypeSnapshot {
        if (this.state.status === "idle") {
            this.enter();
        }

        this.state = {
            ...this.state,
            status: "chosen" satisfies RuntimeStatus,
            selectedChoiceId: "forge_choice_thunder_001",
            eventNames: ["forge_run_enter", "forge_choice"]
        };

        return this.snapshot();
    }

    choose(choiceId: string): M0ForgePrototypeSnapshot {
        if (this.state.status === "idle") {
            this.enter();
        }
        this.state = {
            ...this.state,
            status: "chosen" satisfies RuntimeStatus,
            selectedChoiceId: choiceId,
            eventNames: [...this.state.eventNames, "forge_choice"]
        };
        return this.snapshot();
    }

    complete(): M0ForgePrototypeSnapshot {
        if (this.state.status === "idle") {
            this.enter();
        }

        if (!this.state.selectedChoiceId) {
            this.chooseRecommended();
        }

        this.state = {
            ...this.state,
            status: "completed" satisfies RuntimeStatus,
            rewards: [{ itemId: "灵石", amount: 32, bindRule: "绑定" }],
            eventNames: ["forge_run_enter", "forge_choice", "forge_run_complete"]
        };

        return this.snapshot();
    }
}
