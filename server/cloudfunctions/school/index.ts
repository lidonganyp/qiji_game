import { dispatchCloudFunction, type CloudFunctionEvent } from "../../runtime/cloudFunctionDispatch.js";
import type { ApiResult } from "../../../shared/types/api.types.js";
import type {
  EquipmentSchool,
  EquipmentSchoolState,
  SchoolDefinition,
  SchoolInfoRequest,
  SchoolInfoResponse,
  SchoolActivateRequest,
  SchoolActivateResponse
} from "../../../shared/types/school.types.js";
import {
  createSchoolState,
  calcSchoolCounts,
  getActiveBonuses
} from "../../../shared/domain/school.js";

const SCHOOL_DEFINITIONS: SchoolDefinition[] = [
  {
    schoolId: "berserker", name: "狂战士", primaryTag: "atk", secondaryTags: ["crit"],
    twoSetBonus: { effects: { atk: 50 }, descriptionKey: "berserker_2" },
    fourSetBonus: { effects: { atk: 100, critRate: 0.05 }, descriptionKey: "berserker_4" },
    sixSetBonus: { effects: { atk: 200, critRate: 0.1, critDmg: 0.2 }, descriptionKey: "berserker_6" },
    descriptionKey: "berserker_desc"
  },
  {
    schoolId: "guardian", name: "守护者", primaryTag: "def", secondaryTags: ["hp"],
    twoSetBonus: { effects: { def: 50 }, descriptionKey: "guardian_2" },
    fourSetBonus: { effects: { def: 100, hp: 500 }, descriptionKey: "guardian_4" },
    sixSetBonus: { effects: { def: 200, hp: 1000, dmgReduction: 0.1 }, descriptionKey: "guardian_6" },
    descriptionKey: "guardian_desc"
  },
  {
    schoolId: "shadow", name: "暗影", primaryTag: "spd", secondaryTags: ["dodge"],
    twoSetBonus: { effects: { spd: 50 }, descriptionKey: "shadow_2" },
    fourSetBonus: { effects: { spd: 100, dodgeRate: 0.05 }, descriptionKey: "shadow_4" },
    sixSetBonus: { effects: { spd: 200, dodgeRate: 0.1 }, descriptionKey: "shadow_6" },
    descriptionKey: "shadow_desc"
  },
  {
    schoolId: "sage", name: "贤者", primaryTag: "matk", secondaryTags: ["mp"],
    twoSetBonus: { effects: { matk: 50 }, descriptionKey: "sage_2" },
    fourSetBonus: { effects: { matk: 100, mp: 200 }, descriptionKey: "sage_4" },
    sixSetBonus: { effects: { matk: 200, mp: 500, skillDmg: 0.15 }, descriptionKey: "sage_6" },
    descriptionKey: "sage_desc"
  },
  {
    schoolId: "dragon", name: "龙裔", primaryTag: "all", secondaryTags: ["element"],
    twoSetBonus: { effects: { allStats: 30 }, descriptionKey: "dragon_2" },
    fourSetBonus: { effects: { allStats: 60, elementDmg: 0.1 }, descriptionKey: "dragon_4" },
    sixSetBonus: { effects: { allStats: 100, elementDmg: 0.2 }, descriptionKey: "dragon_6" },
    descriptionKey: "dragon_desc"
  },
  {
    schoolId: "phoenix", name: "凤凰", primaryTag: "regen", secondaryTags: ["fire"],
    twoSetBonus: { effects: { hpRegen: 10 }, descriptionKey: "phoenix_2" },
    fourSetBonus: { effects: { hpRegen: 25, reviveChance: 0.1 }, descriptionKey: "phoenix_4" },
    sixSetBonus: { effects: { hpRegen: 50, reviveChance: 0.25 }, descriptionKey: "phoenix_6" },
    descriptionKey: "phoenix_desc"
  },
  {
    schoolId: "titan", name: "泰坦", primaryTag: "hp", secondaryTags: ["def"],
    twoSetBonus: { effects: { hp: 500 }, descriptionKey: "titan_2" },
    fourSetBonus: { effects: { hp: 1000, def: 50 }, descriptionKey: "titan_4" },
    sixSetBonus: { effects: { hp: 2000, def: 100, shield: 0.1 }, descriptionKey: "titan_6" },
    descriptionKey: "titan_desc"
  },
  {
    schoolId: "void", name: "虚空", primaryTag: "penetration", secondaryTags: ["dark"],
    twoSetBonus: { effects: { penetration: 50 }, descriptionKey: "void_2" },
    fourSetBonus: { effects: { penetration: 100, ignoreDef: 0.1 }, descriptionKey: "void_4" },
    sixSetBonus: { effects: { penetration: 200, ignoreDef: 0.2 }, descriptionKey: "void_6" },
    descriptionKey: "void_desc"
  }
];

let cloudFunction: Record<string, unknown> | undefined;

function getCloudFunction(): Record<string, unknown> {
  cloudFunction ??= new FakeSchoolCloudFunction() as unknown as Record<string, unknown>;
  return cloudFunction;
}

export async function main(event: CloudFunctionEvent): Promise<unknown> {
  return dispatchCloudFunction(getCloudFunction(), event);
}
export class FakeSchoolCloudFunction {
  private states: Map<string, EquipmentSchoolState> = new Map();

  info(request: SchoolInfoRequest): ApiResult<SchoolInfoResponse> {
    const roleId = request.meta.roleId;
    const state = this.ensureState(roleId);

    return {
      ok: true,
      data: {
        state,
        definitions: SCHOOL_DEFINITIONS
      }
    };
  }

  activate(request: SchoolActivateRequest): ApiResult<SchoolActivateResponse> {
    const roleId = request.meta.roleId;
    const previousState = this.ensureState(roleId);
    const previousSchools = { ...previousState.equippedSchools };

    const newCounts = calcSchoolCounts(
      request.equipmentIds
        .filter(isEquipmentSchool)
        .map((schoolId, index) => ({
          equipmentId: `${schoolId}:${index}`,
          schools: [schoolId]
        }))
    );
    const bonuses = getActiveBonuses(newCounts);

    const newState: EquipmentSchoolState = {
      equippedSchools: newCounts,
      activeBonuses: bonuses
    };

    this.states.set(roleId, newState);

    return {
      ok: true,
      data: {
        previousSchools,
        newSchools: newCounts,
        activeBonuses: bonuses
      }
    };
  }

  private ensureState(roleId: string): EquipmentSchoolState {
    if (!this.states.has(roleId)) {
      this.states.set(roleId, createSchoolState());
    }
    return this.states.get(roleId)!;
  }
}

function isEquipmentSchool(value: string): value is EquipmentSchool {
  return ["berserker", "guardian", "shadow", "sage", "dragon", "phoenix", "titan", "void"].includes(value);
}
