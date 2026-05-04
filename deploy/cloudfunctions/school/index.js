// server/runtime/cloudFunctionDispatch.ts
async function dispatchCloudFunction(service, event) {
  const action = event?.action;
  if (typeof action !== "string" || action.length === 0) {
    return {
      ok: false,
      errorCode: "ERR_UNKNOWN_ACTION",
      messageKey: "error.unknown_action"
    };
  }
  const handler = service[action];
  if (typeof handler !== "function") {
    return {
      ok: false,
      errorCode: "ERR_UNKNOWN_ACTION",
      messageKey: "error.unknown_action"
    };
  }
  return handler.call(service, event.data);
}

// shared/domain/school.ts
var SCHOOL_DEFINITIONS = [
  {
    schoolId: "berserker",
    name: "\u72C2\u6218\u58EB",
    primaryTag: "rage",
    secondaryTags: ["fury", "bloodlust", "onslaught"],
    twoSetBonus: { effects: { damageMultiplier: 0.08 }, descriptionKey: "school.berserker.2set" },
    fourSetBonus: { effects: { damageMultiplier: 0.15, attackSpeedMod: 0.1 }, descriptionKey: "school.berserker.4set" },
    sixSetBonus: { effects: { damageMultiplier: 0.25, critRateMod: 0.1, lifestealMod: 0.05 }, descriptionKey: "school.berserker.6set" },
    descriptionKey: "school.berserker.desc"
  },
  {
    schoolId: "guardian",
    name: "\u5B88\u62A4\u8005",
    primaryTag: "shield",
    secondaryTags: ["fortress", "bulwark", "aegis"],
    twoSetBonus: { effects: { damageReduction: 0.05 }, descriptionKey: "school.guardian.2set" },
    fourSetBonus: { effects: { damageReduction: 0.12, hpMod: 0.1 }, descriptionKey: "school.guardian.4set" },
    sixSetBonus: { effects: { damageReduction: 0.2, hpMod: 0.2, shieldMultiplier: 0.15 }, descriptionKey: "school.guardian.6set" },
    descriptionKey: "school.guardian.desc"
  },
  {
    schoolId: "shadow",
    name: "\u6697\u5F71\u523A\u5BA2",
    primaryTag: "stealth",
    secondaryTags: ["assassinate", "poison", "vanish"],
    twoSetBonus: { effects: { critRateMod: 0.05 }, descriptionKey: "school.shadow.2set" },
    fourSetBonus: { effects: { critRateMod: 0.12, damageMultiplier: 0.1 }, descriptionKey: "school.shadow.4set" },
    sixSetBonus: { effects: { critRateMod: 0.2, damageMultiplier: 0.2, extraDropCount: 0.1 }, descriptionKey: "school.shadow.6set" },
    descriptionKey: "school.shadow.desc"
  },
  {
    schoolId: "sage",
    name: "\u8D24\u8005",
    primaryTag: "wisdom",
    secondaryTags: ["meditation", "insight", "harmony"],
    twoSetBonus: { effects: { qiMod: 0.1 }, descriptionKey: "school.sage.2set" },
    fourSetBonus: { effects: { qiMod: 0.2, qiRegenMod: 0.15 }, descriptionKey: "school.sage.4set" },
    sixSetBonus: { effects: { qiMod: 0.35, qiRegenMod: 0.25, expMod: 0.15 }, descriptionKey: "school.sage.6set" },
    descriptionKey: "school.sage.desc"
  },
  {
    schoolId: "dragon",
    name: "\u9F99\u88D4",
    primaryTag: "dragonfire",
    secondaryTags: ["scale", "roar", "flight"],
    twoSetBonus: { effects: { elementDamageMod: 0.08 }, descriptionKey: "school.dragon.2set" },
    fourSetBonus: { effects: { elementDamageMod: 0.18, damageMultiplier: 0.08 }, descriptionKey: "school.dragon.4set" },
    sixSetBonus: { effects: { elementDamageMod: 0.3, damageMultiplier: 0.15, dropQualityWeight: 0.1 }, descriptionKey: "school.dragon.6set" },
    descriptionKey: "school.dragon.desc"
  },
  {
    schoolId: "phoenix",
    name: "\u51E4\u51F0\u6D85\u69C3",
    primaryTag: "rebirth",
    secondaryTags: ["flame", "renewal", "ascend"],
    twoSetBonus: { effects: { hpMod: 0.08 }, descriptionKey: "school.phoenix.2set" },
    fourSetBonus: { effects: { hpMod: 0.18, damageReduction: 0.08 }, descriptionKey: "school.phoenix.4set" },
    sixSetBonus: { effects: { hpMod: 0.3, reviveChance: 0.3, reviveHpPercent: 0.3 }, descriptionKey: "school.phoenix.6set" },
    descriptionKey: "school.phoenix.desc"
  },
  {
    schoolId: "titan",
    name: "\u6CF0\u5766\u4E4B\u529B",
    primaryTag: "might",
    secondaryTags: ["earthshaker", "colossus", "unyielding"],
    twoSetBonus: { effects: { strengthMod: 0.08 }, descriptionKey: "school.titan.2set" },
    fourSetBonus: { effects: { strengthMod: 0.18, staminaMod: 0.1 }, descriptionKey: "school.titan.4set" },
    sixSetBonus: { effects: { strengthMod: 0.3, staminaMod: 0.2, damageMultiplier: 0.1 }, descriptionKey: "school.titan.6set" },
    descriptionKey: "school.titan.desc"
  },
  {
    schoolId: "void",
    name: "\u865A\u7A7A\u884C\u8005",
    primaryTag: "void",
    secondaryTags: ["rift", "null", "oblivion"],
    twoSetBonus: { effects: { goldMod: 0.1 }, descriptionKey: "school.void.2set" },
    fourSetBonus: { effects: { goldMod: 0.2, extraDropCount: 0.08 }, descriptionKey: "school.void.4set" },
    sixSetBonus: { effects: { goldMod: 0.35, extraDropCount: 0.15, dropQualityWeight: 0.15 }, descriptionKey: "school.void.6set" },
    descriptionKey: "school.void.desc"
  }
];
function createSchoolState() {
  return {
    equippedSchools: {},
    activeBonuses: []
  };
}
function getSchoolDef(schoolId) {
  return SCHOOL_DEFINITIONS.find((s) => s.schoolId === schoolId);
}
function calcSchoolCounts(equipmentSchools) {
  const counts = {};
  for (const equip of equipmentSchools) {
    for (const school of equip.schools) {
      counts[school] = (counts[school] ?? 0) + 1;
    }
  }
  return counts;
}
function getActiveBonuses(schoolCounts) {
  const bonuses = [];
  for (const [schoolId, count] of Object.entries(schoolCounts)) {
    const def = getSchoolDef(schoolId);
    if (!def || count === void 0) continue;
    if (count >= 6) {
      bonuses.push(def.sixSetBonus);
      bonuses.push(def.fourSetBonus);
      bonuses.push(def.twoSetBonus);
    } else if (count >= 4) {
      bonuses.push(def.fourSetBonus);
      bonuses.push(def.twoSetBonus);
    } else if (count >= 2) {
      bonuses.push(def.twoSetBonus);
    }
  }
  return bonuses;
}

// server/cloudfunctions/school/index.ts
var SCHOOL_DEFINITIONS2 = [
  {
    schoolId: "berserker",
    name: "\u72C2\u6218\u58EB",
    primaryTag: "atk",
    secondaryTags: ["crit"],
    twoSetBonus: { effects: { atk: 50 }, descriptionKey: "berserker_2" },
    fourSetBonus: { effects: { atk: 100, critRate: 0.05 }, descriptionKey: "berserker_4" },
    sixSetBonus: { effects: { atk: 200, critRate: 0.1, critDmg: 0.2 }, descriptionKey: "berserker_6" },
    descriptionKey: "berserker_desc"
  },
  {
    schoolId: "guardian",
    name: "\u5B88\u62A4\u8005",
    primaryTag: "def",
    secondaryTags: ["hp"],
    twoSetBonus: { effects: { def: 50 }, descriptionKey: "guardian_2" },
    fourSetBonus: { effects: { def: 100, hp: 500 }, descriptionKey: "guardian_4" },
    sixSetBonus: { effects: { def: 200, hp: 1e3, dmgReduction: 0.1 }, descriptionKey: "guardian_6" },
    descriptionKey: "guardian_desc"
  },
  {
    schoolId: "shadow",
    name: "\u6697\u5F71",
    primaryTag: "spd",
    secondaryTags: ["dodge"],
    twoSetBonus: { effects: { spd: 50 }, descriptionKey: "shadow_2" },
    fourSetBonus: { effects: { spd: 100, dodgeRate: 0.05 }, descriptionKey: "shadow_4" },
    sixSetBonus: { effects: { spd: 200, dodgeRate: 0.1 }, descriptionKey: "shadow_6" },
    descriptionKey: "shadow_desc"
  },
  {
    schoolId: "sage",
    name: "\u8D24\u8005",
    primaryTag: "matk",
    secondaryTags: ["mp"],
    twoSetBonus: { effects: { matk: 50 }, descriptionKey: "sage_2" },
    fourSetBonus: { effects: { matk: 100, mp: 200 }, descriptionKey: "sage_4" },
    sixSetBonus: { effects: { matk: 200, mp: 500, skillDmg: 0.15 }, descriptionKey: "sage_6" },
    descriptionKey: "sage_desc"
  },
  {
    schoolId: "dragon",
    name: "\u9F99\u88D4",
    primaryTag: "all",
    secondaryTags: ["element"],
    twoSetBonus: { effects: { allStats: 30 }, descriptionKey: "dragon_2" },
    fourSetBonus: { effects: { allStats: 60, elementDmg: 0.1 }, descriptionKey: "dragon_4" },
    sixSetBonus: { effects: { allStats: 100, elementDmg: 0.2 }, descriptionKey: "dragon_6" },
    descriptionKey: "dragon_desc"
  },
  {
    schoolId: "phoenix",
    name: "\u51E4\u51F0",
    primaryTag: "regen",
    secondaryTags: ["fire"],
    twoSetBonus: { effects: { hpRegen: 10 }, descriptionKey: "phoenix_2" },
    fourSetBonus: { effects: { hpRegen: 25, reviveChance: 0.1 }, descriptionKey: "phoenix_4" },
    sixSetBonus: { effects: { hpRegen: 50, reviveChance: 0.25 }, descriptionKey: "phoenix_6" },
    descriptionKey: "phoenix_desc"
  },
  {
    schoolId: "titan",
    name: "\u6CF0\u5766",
    primaryTag: "hp",
    secondaryTags: ["def"],
    twoSetBonus: { effects: { hp: 500 }, descriptionKey: "titan_2" },
    fourSetBonus: { effects: { hp: 1e3, def: 50 }, descriptionKey: "titan_4" },
    sixSetBonus: { effects: { hp: 2e3, def: 100, shield: 0.1 }, descriptionKey: "titan_6" },
    descriptionKey: "titan_desc"
  },
  {
    schoolId: "void",
    name: "\u865A\u7A7A",
    primaryTag: "penetration",
    secondaryTags: ["dark"],
    twoSetBonus: { effects: { penetration: 50 }, descriptionKey: "void_2" },
    fourSetBonus: { effects: { penetration: 100, ignoreDef: 0.1 }, descriptionKey: "void_4" },
    sixSetBonus: { effects: { penetration: 200, ignoreDef: 0.2 }, descriptionKey: "void_6" },
    descriptionKey: "void_desc"
  }
];
var cloudFunction;
function getCloudFunction() {
  cloudFunction ??= new FakeSchoolCloudFunction();
  return cloudFunction;
}
async function main(event) {
  return dispatchCloudFunction(getCloudFunction(), event);
}
var FakeSchoolCloudFunction = class {
  states = /* @__PURE__ */ new Map();
  info(request) {
    const roleId = request.meta.roleId;
    const state = this.ensureState(roleId);
    return {
      ok: true,
      data: {
        state,
        definitions: SCHOOL_DEFINITIONS2
      }
    };
  }
  activate(request) {
    const roleId = request.meta.roleId;
    const previousState = this.ensureState(roleId);
    const previousSchools = { ...previousState.equippedSchools };
    const newCounts = calcSchoolCounts(
      request.equipmentIds.filter(isEquipmentSchool).map((schoolId, index) => ({
        equipmentId: `${schoolId}:${index}`,
        schools: [schoolId]
      }))
    );
    const bonuses = getActiveBonuses(newCounts);
    const newState = {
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
  ensureState(roleId) {
    if (!this.states.has(roleId)) {
      this.states.set(roleId, createSchoolState());
    }
    return this.states.get(roleId);
  }
};
function isEquipmentSchool(value) {
  return ["berserker", "guardian", "shadow", "sage", "dragon", "phoenix", "titan", "void"].includes(value);
}
export {
  FakeSchoolCloudFunction,
  main
};
