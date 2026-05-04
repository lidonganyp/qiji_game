import { _decorator, Component, Label } from "cc";

const { ccclass, property } = _decorator;

export interface M0ForgeChoiceView {
    choiceId: string;
    textKey: string;
    recommended: boolean;
}

export interface M0ForgeRewardView {
    itemId: string;
    amount: number;
    bindRule: string;
}

export interface M0ForgePrototypeSnapshot {
    status: string;
    stageNo?: number;
    durationSec?: number;
    choices: M0ForgeChoiceView[];
    recommendedChoiceId?: string;
    selectedChoiceId?: string;
    rewards: M0ForgeRewardView[];
    eventNames: string[];
    errorCode?: string;
}

@ccclass("M0ForgePrototypeViewComp")
export class M0ForgePrototypeViewComp extends Component {
    @property(Label)
    statusLabel: Label | null = null;

    @property(Label)
    stageLabel: Label | null = null;

    @property(Label)
    choicesLabel: Label | null = null;

    @property(Label)
    rewardLabel: Label | null = null;

    @property(Label)
    eventLabel: Label | null = null;

    render(snapshot: M0ForgePrototypeSnapshot) {
        this.setText(this.statusLabel, snapshot.errorCode ?? snapshot.status);
        this.setText(
            this.stageLabel,
            snapshot.stageNo
                ? `stage ${snapshot.stageNo} / ${snapshot.durationSec ?? 0}s`
                : "stage pending"
        );
        this.setText(this.choicesLabel, this.formatChoices(snapshot));
        this.setText(this.rewardLabel, this.formatRewards(snapshot));
        this.setText(this.eventLabel, snapshot.eventNames.join(" -> "));
    }

    private formatChoices(snapshot: M0ForgePrototypeSnapshot): string {
        if (snapshot.choices.length === 0) {
            return "choices pending";
        }

        return snapshot.choices
            .map((choice) => {
                const marks = [
                    choice.recommended ? "recommended" : "",
                    choice.choiceId === snapshot.selectedChoiceId ? "selected" : ""
                ].filter(Boolean);
                const suffix = marks.length > 0 ? ` (${marks.join(", ")})` : "";
                return `${choice.textKey}${suffix}`;
            })
            .join("\n");
    }

    private formatRewards(snapshot: M0ForgePrototypeSnapshot): string {
        if (snapshot.rewards.length === 0) {
            return "rewards pending";
        }

        return snapshot.rewards
            .map((reward) => `${reward.itemId} x${reward.amount} [${reward.bindRule}]`)
            .join("\n");
    }

    private setText(label: Label | null, value: string) {
        if (label) {
            label.string = value;
        }
    }
}

