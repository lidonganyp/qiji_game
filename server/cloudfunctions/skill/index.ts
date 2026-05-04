import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
import type { ApiResult } from "../../../shared/types/api.types.js";
import type { ConfigRecord, SkillConfig } from "../../../shared/types/config.types.js";
import type {
  SkillListRequest,
  SkillListResponse,
  SkillUpgradeRequest,
  SkillUpgradeResponse,
  SkillCastRequest,
  SkillCastResponse,
  PlayerSkill,
  SkillUpgradeInfo
} from "../../../shared/types/skill.types.js";
import {
  createSkillState,
  unlockSkill,
  canUpgradeSkill,
  getUpgradeCost,
  getSkillEffect,
  checkTrigger,
  castSkill,
  cleanupExpiredBuffs
} from "../../../shared/domain/skill.js";

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakeSkillCloudFunction([]) as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakeSkillCloudFunction {
  private skillStates: Map<string, { state: ReturnType<typeof createSkillState>; classId: string; level: number; rebirth: number }> = new Map();

  constructor(private readonly records: ConfigRecord[]) {}

  setPlayerProgress(roleId: string, progress: { classId?: string; level?: number; rebirth?: number }): void {
    const player = this.ensurePlayer(roleId, progress.classId ?? "class_sword_001");
    player.classId = progress.classId ?? player.classId;
    player.level = progress.level ?? player.level;
    player.rebirth = progress.rebirth ?? player.rebirth;
  }

  list(request: SkillListRequest): ApiResult<SkillListResponse> {
    const roleId = request.meta.roleId;
    const player = this.ensurePlayer(roleId, "class_sword_001");
    const nowMs = request.meta.timestamp;

    this.autoUnlockSkills(player, nowMs);
    const state = cleanupExpiredBuffs(player.state, nowMs);

    const availableUpgrades: SkillUpgradeInfo[] = [];
    for (const skill of state.skills) {
      const config = this.findSkillConfig(skill.skillId);
      if (config && canUpgradeSkill(state, config)) {
        const cost = getUpgradeCost(config, skill.level);
        const nextEffect = getSkillEffect(config, skill.level + 1);
        availableUpgrades.push({
          skillId: skill.skillId,
          currentLevel: skill.level,
          maxLevel: config.maxLevel,
          cost,
          nextEffect
        });
      }
    }

    return {
      ok: true,
      data: {
        skills: state.skills,
        activeBuffs: state.activeBuffs,
        availableUpgrades
      }
    };
  }

  upgrade(request: SkillUpgradeRequest): ApiResult<SkillUpgradeResponse> {
    try {
      const roleId = request.meta.roleId;
      const player = this.ensurePlayer(roleId, "class_sword_001");
      const config = this.findSkillConfig(request.skillId);

      if (!config) {
        return { ok: false, errorCode: "ERR_SKILL_NOT_FOUND", messageKey: "error.skill_not_found" };
      }

      const skill = player.state.skills.find((s) => s.skillId === request.skillId);
      if (!skill) {
        return { ok: false, errorCode: "ERR_SKILL_NOT_UNLOCKED", messageKey: "error.skill_not_unlocked" };
      }

      if (!canUpgradeSkill(player.state, config)) {
        return { ok: false, errorCode: "ERR_SKILL_MAX_LEVEL", messageKey: "error.skill_max_level" };
      }

      const cost = getUpgradeCost(config, skill.level);
      skill.level += 1;
      const newEffect = getSkillEffect(config, skill.level);

      return {
        ok: true,
        data: {
          skill: { ...skill },
          newEffect,
          cost
        }
      };
    } catch (err) {
      return { ok: false, errorCode: "ERR_INTERNAL", messageKey: "error.internal" };
    }
  }

  cast(request: SkillCastRequest): ApiResult<SkillCastResponse> {
    try {
      const roleId = request.meta.roleId;
      const player = this.ensurePlayer(roleId, "class_sword_001");
      const nowMs = request.meta.timestamp;
      const config = this.findSkillConfig(request.skillId);

      if (!config) {
        return { ok: false, errorCode: "ERR_SKILL_NOT_FOUND", messageKey: "error.skill_not_found" };
      }

      this.autoUnlockSkills(player, nowMs);
      const skill = player.state.skills.find((s) => s.skillId === request.skillId);
      if (!skill) {
        return { ok: false, errorCode: "ERR_SKILL_NOT_UNLOCKED", messageKey: "error.skill_not_unlocked" };
      }

      if (!checkTrigger(config, request.context, player.state, nowMs)) {
        return {
          ok: true,
          data: { cast: false, effects: [] }
        };
      }

      const result = castSkill(config, player.state, request.context, nowMs);
      player.state = result.state;

      return {
        ok: true,
        data: { cast: true, effects: result.effects }
      };
    } catch (err) {
      return { ok: false, errorCode: "ERR_INTERNAL", messageKey: "error.internal" };
    }
  }

  private ensurePlayer(roleId: string, classId: string) {
    if (!this.skillStates.has(roleId)) {
      this.skillStates.set(roleId, {
        state: createSkillState(),
        classId,
        level: 1,
        rebirth: 0
      });
    }
    return this.skillStates.get(roleId)!;
  }

  private autoUnlockSkills(
    player: { state: ReturnType<typeof createSkillState>; classId: string; level: number; rebirth: number },
    nowMs: number
  ) {
    const classSkills = this.records.filter(
      (r): r is SkillConfig =>
        r.table === "skill_config" && (r as SkillConfig).classId === player.classId
    );

    for (const config of classSkills) {
      const alreadyUnlocked = player.state.skills.some((s) => s.skillId === config.skillId);
      if (alreadyUnlocked) continue;

      let shouldUnlock = false;
      switch (config.unlockCondition) {
        case "initial":
          shouldUnlock = true;
          break;
        case "level":
          shouldUnlock = player.level >= config.unlockValue;
          break;
        case "rebirth":
          shouldUnlock = player.rebirth >= config.unlockValue;
          break;
      }

      if (shouldUnlock) {
        player.state = unlockSkill(player.state, config, nowMs);
      }
    }
  }

  private findSkillConfig(skillId: string): SkillConfig | undefined {
    return this.records.find(
      (r): r is SkillConfig =>
        r.table === "skill_config" && (r as SkillConfig).skillId === skillId
    ) as SkillConfig | undefined;
  }
}
