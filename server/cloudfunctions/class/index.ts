import type { ApiResult } from "../../../shared/types/api.types.js";
import type { ConfigRecord, ClassConfig } from "../../../shared/types/config.types.js";
import type {
  ClassInfoRequest,
  ClassInfoResponse,
  ClassDefinition,
  PlayerClass
} from "../../../shared/types/class.types.js";
import { createPlayerClass, calculateAttrs } from "../../../shared/domain/class.js";

export class FakeClassCloudFunction {
  private playerClasses: Map<string, PlayerClass> = new Map();

  constructor(private readonly records: ConfigRecord[]) {}

  info(request: ClassInfoRequest): ApiResult<ClassInfoResponse> {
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

  private ensurePlayerClass(roleId: string, defaultClassId: string): PlayerClass {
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

  private getClassDefinition(classId: string): ClassDefinition | undefined {
    const config = this.records.find(
      (r): r is ClassConfig =>
        r.table === "class_config" && (r as ClassConfig).classId === classId
    ) as ClassConfig | undefined;

    if (!config) return undefined;

    return {
      classId: config.classId,
      name: config.name,
      mainAttr: config.mainAttr,
      attackType: config.mainAttr === "strength" ? "physical"
        : config.mainAttr === "intelligence" ? "magical"
        : config.mainAttr === "all" ? "hybrid"
        : "physical",
      baseAttrs: config.baseAttrs as unknown as ClassDefinition["baseAttrs"],
      growthAttrs: config.growthAttrs as unknown as ClassDefinition["growthAttrs"],
      skillIds: config.skillIds,
      descriptionKey: `class.${config.classId}.desc`
    };
  }

  private getAllClassDefinitions(): ClassDefinition[] {
    return this.records
      .filter((r): r is ClassConfig => r.table === "class_config")
      .map((config) => this.getClassDefinition(config.classId)!)
      .filter(Boolean);
  }
}
