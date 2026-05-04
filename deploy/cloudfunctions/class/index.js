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

// shared/domain/class.ts
function createPlayerClass(classDef, level) {
  const attrs = calculateAttrs(classDef, level, 0);
  return {
    classId: classDef.classId,
    level,
    rebirth: 0,
    attrs,
    bonusAttrPoints: 0
  };
}
function calculateAttrs(classDef, level, rebirthBonus) {
  const safeLevel = Math.max(1, level);
  const base = classDef.baseAttrs;
  const growth = classDef.growthAttrs;
  return {
    strength: base.strength + growth.strength * (safeLevel - 1) + rebirthBonus * 0.2,
    intelligence: base.intelligence + growth.intelligence * (safeLevel - 1) + rebirthBonus * 0.2,
    agility: base.agility + growth.agility * (safeLevel - 1) + rebirthBonus * 0.2,
    stamina: base.stamina + growth.stamina * (safeLevel - 1) + rebirthBonus * 0.2,
    spirit: base.spirit + growth.spirit * (safeLevel - 1) + rebirthBonus * 0.2,
    hp: base.hp + growth.hp * (safeLevel - 1) + rebirthBonus * 20,
    qi: base.qi + growth.qi * (safeLevel - 1) + rebirthBonus * 10
  };
}

// server/cloudfunctions/class/index.ts
var cloudFunction;
function getCloudFunction() {
  cloudFunction ??= new FakeClassCloudFunction([]);
  return cloudFunction;
}
async function main(event) {
  return dispatchCloudFunction(getCloudFunction(), event);
}
var FakeClassCloudFunction = class {
  constructor(records) {
    this.records = records;
  }
  records;
  playerClasses = /* @__PURE__ */ new Map();
  info(request) {
    const roleId = request.meta.roleId;
    const playerClass = this.ensurePlayerClass(roleId, "class_sword_001");
    const availableClasses = this.getAllClassDefinitions();
    return {
      ok: true,
      data: {
        playerClass,
        availableClasses
      }
    };
  }
  ensurePlayerClass(roleId, defaultClassId) {
    if (!this.playerClasses.has(roleId)) {
      const classDef = this.getClassDefinition(defaultClassId);
      if (classDef) {
        this.playerClasses.set(roleId, createPlayerClass(classDef, 1));
      }
    }
    return this.playerClasses.get(roleId) ?? createPlayerClass(
      this.getClassDefinition(defaultClassId) ?? this.getAllClassDefinitions()[0],
      1
    );
  }
  getClassDefinition(classId) {
    const config = this.records.find(
      (r) => r.table === "class_config" && r.classId === classId
    );
    if (!config) return void 0;
    return {
      classId: config.classId,
      name: config.name,
      mainAttr: config.mainAttr,
      attackType: config.mainAttr === "strength" ? "physical" : config.mainAttr === "intelligence" ? "magical" : config.mainAttr === "all" ? "hybrid" : "physical",
      baseAttrs: config.baseAttrs,
      growthAttrs: config.growthAttrs,
      skillIds: config.skillIds,
      descriptionKey: `class.${config.classId}.desc`
    };
  }
  getAllClassDefinitions() {
    return this.records.filter((r) => r.table === "class_config").map((config) => this.getClassDefinition(config.classId)).filter(Boolean);
  }
};
export {
  FakeClassCloudFunction,
  main
};
